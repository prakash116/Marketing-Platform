import {
  type ConnectionCounts,
  type ConnectionListQuery,
  type ConnectionPerson,
  type ConnectionView,
  type CursorMeta,
  ErrorCode,
  NotificationType,
  type RequestConnectionInput,
} from "@aurevia/shared";
import { HttpStatus, Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { CacheKeys } from "../../common/cache-keys";
import { AppException } from "../../common/exceptions/app.exception";
import { type Paginated, paginateCursor, toPrismaCursor } from "../../common/utils/pagination";
import { PrismaService } from "../../infra/prisma/prisma.service";
import { RedisService } from "../../infra/redis/redis.service";
import { MediaService } from "../media/media.service";
import { NotificationsService } from "../notifications/notifications.service";

const userInclude = {
  creatorProfile: { select: { id: true, displayName: true, username: true, avatar: true } },
  businessProfile: { select: { id: true, businessName: true, slug: true, logo: true } },
} satisfies Prisma.UserInclude;

const include = {
  requester: { include: userInclude },
  addressee: { include: userInclude },
} satisfies Prisma.ConnectionInclude;

type ConnectionRow = Prisma.ConnectionGetPayload<{ include: typeof include }>;
type UserWithProfiles = ConnectionRow["requester"];

/**
 * The other side's kind, matching person(): a user counts as a business when they have a
 * business profile and no public creator username.
 */
function otherWhere(kind: "creator" | "business" | undefined): Prisma.UserWhereInput {
  if (kind === "creator") return { creatorProfile: { is: { username: { not: null } } } };
  if (kind === "business") {
    return {
      businessProfile: { isNot: null },
      NOT: { creatorProfile: { is: { username: { not: null } } } },
    };
  }
  return {};
}

const connectionNotFound = () =>
  new AppException(HttpStatus.NOT_FOUND, ErrorCode.PROFILE_NOT_FOUND, "Connection not found");

@Injectable()
export class ConnectionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly media: MediaService,
    private readonly notifications: NotificationsService,
    private readonly redis: RedisService,
  ) {}

  async request(userId: string, input: RequestConnectionInput): Promise<ConnectionView> {
    const target = input.creatorId
      ? await this.prisma.creatorProfile.findFirst({
          where: { id: input.creatorId, status: "ACTIVE", user: { deletedAt: null } },
          select: { userId: true },
        })
      : await this.prisma.businessProfile.findFirst({
          where: { id: input.businessId, deletedAt: null, user: { deletedAt: null } },
          select: { userId: true },
        });
    if (!target) {
      throw new AppException(
        HttpStatus.NOT_FOUND,
        ErrorCode.PROFILE_NOT_FOUND,
        "Profile not found",
      );
    }
    if (target.userId === userId) {
      throw new AppException(
        HttpStatus.UNPROCESSABLE_ENTITY,
        ErrorCode.CONFLICT,
        "You cannot connect with yourself",
      );
    }

    // One row per pair, whichever side asked first.
    const existing = await this.prisma.connection.findFirst({
      where: {
        OR: [
          { requesterId: userId, addresseeId: target.userId },
          { requesterId: target.userId, addresseeId: userId },
        ],
      },
      include,
    });
    if (existing) {
      // They already asked me: asking back accepts it.
      if (existing.status === "PENDING" && existing.addresseeId === userId) {
        return this.accept(userId, existing.id);
      }
      if (existing.status === "DECLINED" && existing.requesterId === userId) {
        // A declined request can be sent again; reset it to pending.
        const reset = await this.prisma.connection.update({
          where: { id: existing.id },
          data: { status: "PENDING", message: input.message ?? null, respondedAt: null },
          include,
        });
        await this.notifyRequest(reset);
        return this.toView(reset, userId);
      }
      throw new AppException(
        HttpStatus.CONFLICT,
        ErrorCode.CONFLICT,
        existing.status === "ACCEPTED"
          ? "You are already connected"
          : "A request is already pending",
      );
    }

    try {
      const created = await this.prisma.connection.create({
        data: { requesterId: userId, addresseeId: target.userId, message: input.message },
        include,
      });
      await this.notifyRequest(created);
      return this.toView(created, userId);
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
        throw new AppException(
          HttpStatus.CONFLICT,
          ErrorCode.CONFLICT,
          "A request is already pending",
        );
      }
      throw err;
    }
  }

  async accept(userId: string, connectionId: string): Promise<ConnectionView> {
    const row = await this.pendingFor(userId, connectionId);
    const updated = await this.prisma.connection.update({
      where: { id: row.id },
      data: { status: "ACCEPTED", respondedAt: new Date() },
      include,
    });
    await this.notifications.notify({
      userId: updated.requesterId,
      type: NotificationType.CONNECTION_ACCEPTED,
      title: "Connection accepted",
      body: `${this.person(updated.addressee).name} accepted your connection request.`,
      link: this.linkFor(updated.requester),
    });
    await this.bustCaches(updated);
    return this.toView(updated, userId);
  }

  async decline(userId: string, connectionId: string): Promise<ConnectionView> {
    const row = await this.pendingFor(userId, connectionId);
    const updated = await this.prisma.connection.update({
      where: { id: row.id },
      data: { status: "DECLINED", respondedAt: new Date() },
      include,
    });
    return this.toView(updated, userId);
  }

  /** Either side can remove an accepted connection (or withdraw their own pending request). */
  async remove(userId: string, connectionId: string): Promise<void> {
    const row = await this.prisma.connection.findFirst({
      where: {
        id: connectionId,
        OR: [
          { requesterId: userId, status: { in: ["PENDING", "ACCEPTED"] } },
          { addresseeId: userId, status: "ACCEPTED" },
        ],
      },
      include,
    });
    if (!row) throw connectionNotFound();
    await this.prisma.connection.delete({ where: { id: row.id } });
    await this.bustCaches(row);
  }

  async list(
    userId: string,
    query: ConnectionListQuery,
  ): Promise<Paginated<ConnectionView, CursorMeta>> {
    const other = otherWhere(query.kind);
    const where: Prisma.ConnectionWhereInput =
      query.status === "ACCEPTED"
        ? {
            status: "ACCEPTED",
            OR: [
              { requesterId: userId, addressee: other },
              { addresseeId: userId, requester: other },
            ],
          }
        : query.direction === "incoming"
          ? { status: "PENDING", addresseeId: userId, requester: other }
          : { status: "PENDING", requesterId: userId, addressee: other };
    const rows = await this.prisma.connection.findMany({
      where,
      include,
      orderBy: { createdAt: "desc" },
      ...toPrismaCursor(query),
    });
    return paginateCursor(
      rows.map((r) => this.toView(r, userId)),
      query,
    );
  }

  async counts(userId: string): Promise<ConnectionCounts> {
    const [accepted, incoming, outgoing] = await Promise.all([
      this.prisma.connection.count({
        where: { status: "ACCEPTED", OR: [{ requesterId: userId }, { addresseeId: userId }] },
      }),
      this.prisma.connection.count({ where: { status: "PENDING", addresseeId: userId } }),
      this.prisma.connection.count({ where: { status: "PENDING", requesterId: userId } }),
    ]);
    return { accepted, incoming, outgoing };
  }

  // ------------------------------------------------------------------ helpers

  private async pendingFor(userId: string, connectionId: string) {
    const row = await this.prisma.connection.findFirst({
      where: { id: connectionId, addresseeId: userId, status: "PENDING" },
    });
    if (!row) throw connectionNotFound();
    return row;
  }

  private async notifyRequest(row: ConnectionRow): Promise<void> {
    await this.notifications.notify({
      userId: row.addresseeId,
      type: NotificationType.CONNECTION_REQUEST,
      title: "New connection request",
      body: `${this.person(row.requester).name} wants to connect.`,
      link: row.addressee.businessProfile ? "/business/connections" : "/creator/connections",
    });
    if (row.addressee.businessProfile) {
      await this.redis.cacheDel(CacheKeys.businessDashboard(row.addressee.businessProfile.id));
    }
  }

  /** Public pages and dashboards show connection counts; drop them after a change. */
  private async bustCaches(row: ConnectionRow): Promise<void> {
    const keys: string[] = [];
    for (const u of [row.requester, row.addressee]) {
      if (u.creatorProfile?.username) keys.push(CacheKeys.publicCreator(u.creatorProfile.username));
      if (u.businessProfile?.slug) keys.push(CacheKeys.publicBusiness(u.businessProfile.slug));
      if (u.businessProfile) keys.push(CacheKeys.businessDashboard(u.businessProfile.id));
    }
    await this.redis.cacheDel(...keys);
  }

  private person(u: UserWithProfiles): ConnectionPerson {
    if (u.businessProfile && !u.creatorProfile?.username) {
      return {
        profileId: u.businessProfile.id,
        name: u.businessProfile.businessName ?? "Business",
        avatarUrl: this.media.publicUrl(u.businessProfile.logo),
        kind: "business",
        handle: u.businessProfile.slug,
      };
    }
    return {
      profileId: u.creatorProfile?.id ?? null,
      name: u.creatorProfile?.displayName ?? u.creatorProfile?.username ?? u.name ?? "Member",
      avatarUrl: this.media.publicUrl(u.creatorProfile?.avatar ?? null),
      kind: "creator",
      handle: u.creatorProfile?.username ?? null,
    };
  }

  private linkFor(u: UserWithProfiles): string {
    return u.businessProfile ? "/business/connections" : "/creator/connections";
  }

  private toView(row: ConnectionRow, viewerUserId: string): ConnectionView {
    const other = row.requesterId === viewerUserId ? row.addressee : row.requester;
    return {
      id: row.id,
      status: row.status,
      message: row.message,
      other: this.person(other),
      createdAt: row.createdAt.toISOString(),
      respondedAt: row.respondedAt?.toISOString() ?? null,
    };
  }
}
