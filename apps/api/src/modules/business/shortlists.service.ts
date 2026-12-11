import {
  ErrorCode,
  SHORTLIST_LIMITS,
  type AddShortlistItemInput,
  type CreateShortlistInput,
  type CreatorSearchCard,
  type ShortlistSummary,
} from "@aurevia/shared";
import { HttpStatus, Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { AppException } from "../../common/exceptions/app.exception";
import { PrismaService } from "../../infra/prisma/prisma.service";
import { CreatorSearchService } from "../creators/creator-search.service";

export interface ShortlistItemView {
  creator: CreatorSearchCard;
  note: string | null;
  addedAt: string;
}

export interface ShortlistDetail extends ShortlistSummary {
  items: ShortlistItemView[];
}

function notFound(): AppException {
  return new AppException(HttpStatus.NOT_FOUND, ErrorCode.NOT_FOUND, "Shortlist not found");
}

@Injectable()
export class ShortlistsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly search: CreatorSearchService,
  ) {}

  private async businessOf(userId: string) {
    const profile = await this.prisma.businessProfile.findFirst({
      where: { userId, deletedAt: null },
      select: { id: true },
    });
    if (!profile) {
      throw new AppException(
        HttpStatus.NOT_FOUND,
        ErrorCode.PROFILE_NOT_FOUND,
        "Business profile not found",
      );
    }
    return profile;
  }

  private async owned(userId: string, shortlistId: string) {
    const business = await this.businessOf(userId);
    const shortlist = await this.prisma.shortlist.findFirst({
      where: { id: shortlistId, businessId: business.id },
    });
    if (!shortlist) throw notFound();
    return shortlist;
  }

  /** With `creatorId`, each list also says whether that creator is on it (save popover). */
  async list(userId: string, creatorId?: string): Promise<ShortlistSummary[]> {
    const business = await this.businessOf(userId);
    const lists = await this.prisma.shortlist.findMany({
      where: { businessId: business.id },
      include: {
        _count: { select: { items: true } },
        ...(creatorId ? { items: { where: { creatorId }, select: { creatorId: true } } } : {}),
      },
      orderBy: { updatedAt: "desc" },
    });
    return lists.map((l) => ({
      id: l.id,
      name: l.name,
      creatorCount: l._count.items,
      updatedAt: l.updatedAt.toISOString(),
      ...(creatorId ? { hasCreator: l.items.length > 0 } : {}),
    }));
  }

  async create(userId: string, input: CreateShortlistInput): Promise<ShortlistSummary> {
    const business = await this.businessOf(userId);
    const count = await this.prisma.shortlist.count({ where: { businessId: business.id } });
    if (count >= SHORTLIST_LIMITS.lists) {
      throw new AppException(
        HttpStatus.CONFLICT,
        ErrorCode.LIMIT_REACHED,
        `You can keep up to ${SHORTLIST_LIMITS.lists} shortlists`,
      );
    }
    try {
      const created = await this.prisma.shortlist.create({
        data: { businessId: business.id, name: input.name },
      });
      return {
        id: created.id,
        name: created.name,
        creatorCount: 0,
        updatedAt: created.updatedAt.toISOString(),
      };
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
        throw new AppException(
          HttpStatus.CONFLICT,
          ErrorCode.CONFLICT,
          "A shortlist with that name already exists",
        );
      }
      throw e;
    }
  }

  async rename(userId: string, shortlistId: string, input: CreateShortlistInput): Promise<void> {
    await this.owned(userId, shortlistId);
    try {
      await this.prisma.shortlist.update({
        where: { id: shortlistId },
        data: { name: input.name },
      });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
        throw new AppException(
          HttpStatus.CONFLICT,
          ErrorCode.CONFLICT,
          "A shortlist with that name already exists",
        );
      }
      throw e;
    }
  }

  async remove(userId: string, shortlistId: string): Promise<void> {
    await this.owned(userId, shortlistId);
    await this.prisma.shortlist.delete({ where: { id: shortlistId } });
  }

  async detail(userId: string, shortlistId: string): Promise<ShortlistDetail> {
    const shortlist = await this.owned(userId, shortlistId);
    const items = await this.prisma.shortlistItem.findMany({
      where: { shortlistId },
      orderBy: { createdAt: "desc" },
    });
    const cards = await this.search.cardsByIds(items.map((i) => i.creatorId));
    const byId = new Map(cards.map((c) => [c.id, c]));
    return {
      id: shortlist.id,
      name: shortlist.name,
      creatorCount: items.length,
      updatedAt: shortlist.updatedAt.toISOString(),
      items: items.flatMap((i) => {
        const creator = byId.get(i.creatorId);
        return creator ? [{ creator, note: i.note, addedAt: i.createdAt.toISOString() }] : [];
      }),
    };
  }

  async addItem(userId: string, shortlistId: string, input: AddShortlistItemInput): Promise<void> {
    await this.owned(userId, shortlistId);
    const creator = await this.prisma.creatorProfile.findFirst({
      where: { id: input.creatorId, status: "ACTIVE", user: { deletedAt: null } },
      select: { id: true },
    });
    if (!creator) {
      throw new AppException(HttpStatus.NOT_FOUND, ErrorCode.NOT_FOUND, "Creator not found");
    }
    const count = await this.prisma.shortlistItem.count({ where: { shortlistId } });
    if (count >= SHORTLIST_LIMITS.creators) {
      throw new AppException(
        HttpStatus.CONFLICT,
        ErrorCode.LIMIT_REACHED,
        `A shortlist holds up to ${SHORTLIST_LIMITS.creators} creators`,
      );
    }
    await this.prisma.shortlistItem.upsert({
      where: { shortlistId_creatorId: { shortlistId, creatorId: input.creatorId } },
      create: { shortlistId, creatorId: input.creatorId, note: input.note ?? null },
      update: { note: input.note ?? undefined },
    });
    await this.touch(shortlistId);
  }

  async updateNote(
    userId: string,
    shortlistId: string,
    creatorId: string,
    note: string | null,
  ): Promise<void> {
    await this.owned(userId, shortlistId);
    try {
      await this.prisma.shortlistItem.update({
        where: { shortlistId_creatorId: { shortlistId, creatorId } },
        data: { note },
      });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2025") throw notFound();
      throw e;
    }
  }

  async removeItem(userId: string, shortlistId: string, creatorId: string): Promise<void> {
    await this.owned(userId, shortlistId);
    await this.prisma.shortlistItem.deleteMany({
      where: { shortlistId, creatorId },
    });
    await this.touch(shortlistId);
  }

  private async touch(shortlistId: string): Promise<void> {
    await this.prisma.shortlist.update({
      where: { id: shortlistId },
      data: { updatedAt: new Date() },
    });
  }
}
