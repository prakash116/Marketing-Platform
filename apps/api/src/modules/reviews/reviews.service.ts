import {
  type ContractReviewsView,
  ContractStatus,
  type CursorMeta,
  ErrorCode,
  type MyReviewView,
  type MyReviewsQuery,
  type MyReviewsSummary,
  type ReviewCounterpart,
  type ReviewBusinessInput,
  type ReviewCreatorInput,
} from "@aurevia/shared";
import { HttpStatus, Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { AppException } from "../../common/exceptions/app.exception";
import { type Paginated, paginateCursor, toPrismaCursor } from "../../common/utils/pagination";
import { PrismaService } from "../../infra/prisma/prisma.service";
import { MediaService } from "../media/media.service";

export type ReviewSide = "business" | "creator";

const reviewInclude = {
  contract: { select: { job: { select: { title: true } }, offer: { select: { title: true } } } },
  creator: { select: { id: true, displayName: true, username: true, avatar: true } },
  business: { select: { id: true, businessName: true, slug: true, logo: true } },
} as const;

type ReviewRow = {
  id: string;
  contractId: string;
  rating: number;
  text: string | null;
  createdAt: Date;
  contract: { job: { title: string } | null; offer: { title: string } | null };
  creator: { id: string; displayName: string | null; username: string | null; avatar: unknown };
  business: { id: string; businessName: string | null; slug: string | null; logo: unknown };
};

const contractTitle = (c: ReviewRow["contract"]) =>
  c.job?.title ?? c.offer?.title ?? "Direct offer";

const contractNotFound = () =>
  new AppException(HttpStatus.NOT_FOUND, ErrorCode.PROFILE_NOT_FOUND, "Contract not found");
const alreadyReviewed = () =>
  new AppException(HttpStatus.CONFLICT, ErrorCode.CONFLICT, "You already reviewed this contract");

/** Statuses from which the work is finished and can be reviewed. */
const REVIEWABLE = new Set<string>([
  ContractStatus.APPROVED,
  ContractStatus.PAYOUT_PENDING,
  ContractStatus.PAID_OUT,
]);

@Injectable()
export class ReviewsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly media: MediaService,
  ) {}

  /** The caller's profile id for this side; 404 when they have none. */
  private async profileId(userId: string, side: ReviewSide): Promise<string> {
    const row =
      side === "business"
        ? await this.prisma.businessProfile.findFirst({
            where: { userId, deletedAt: null },
            select: { id: true },
          })
        : await this.prisma.creatorProfile.findUnique({ where: { userId }, select: { id: true } });
    if (!row) {
      throw new AppException(
        HttpStatus.NOT_FOUND,
        ErrorCode.PROFILE_NOT_FOUND,
        "Profile not found",
      );
    }
    return row.id;
  }

  /**
   * Reviews I received or gave. Business: received = creators' reviews of me (BusinessReview),
   * given = my reviews of creators (ContractReview). Creator: the other way round.
   */
  async mine(
    userId: string,
    side: ReviewSide,
    query: MyReviewsQuery,
  ): Promise<Paginated<MyReviewView, CursorMeta>> {
    const id = await this.profileId(userId, side);
    const ofBusiness = (side === "business") === (query.direction === "received");
    const where = side === "business" ? { businessId: id } : { creatorId: id };
    const args = {
      where,
      include: reviewInclude,
      orderBy: { createdAt: "desc" as const },
      ...toPrismaCursor(query),
    };
    const rows = (ofBusiness
      ? await this.prisma.businessReview.findMany(args)
      : await this.prisma.contractReview.findMany(args)) as unknown as ReviewRow[];
    // The counterpart is always the other side of the contract.
    const items = rows.map((r) => ({
      id: r.id,
      contractId: r.contractId,
      contractTitle: contractTitle(r.contract),
      rating: r.rating,
      text: r.text,
      createdAt: r.createdAt.toISOString(),
      counterpart: this.counterpart(r, side === "business" ? "creator" : "business"),
    }));
    return paginateCursor(items, query);
  }

  async summary(userId: string, side: ReviewSide): Promise<MyReviewsSummary> {
    const id = await this.profileId(userId, side);
    const mine = side === "business" ? { businessId: id } : { creatorId: id };
    const [grouped, givenCount, pending] = await Promise.all([
      side === "business"
        ? this.prisma.businessReview.groupBy({ by: ["rating"], where: mine, _count: true })
        : this.prisma.contractReview.groupBy({ by: ["rating"], where: mine, _count: true }),
      side === "business"
        ? this.prisma.contractReview.count({ where: mine })
        : this.prisma.businessReview.count({ where: mine }),
      this.prisma.contract.findMany({
        where: {
          ...mine,
          status: { in: [...REVIEWABLE] as ContractStatus[] },
          ...(side === "business" ? { review: { is: null } } : { businessReview: { is: null } }),
        },
        orderBy: { updatedAt: "desc" },
        take: 10,
        select: {
          id: true,
          job: { select: { title: true } },
          offer: { select: { title: true } },
          creator: { select: { displayName: true, username: true } },
          business: { select: { businessName: true } },
        },
      }),
    ]);
    const distribution: [number, number, number, number, number] = [0, 0, 0, 0, 0];
    let count = 0;
    let sum = 0;
    for (const g of grouped) {
      if (g.rating >= 1 && g.rating <= 5) distribution[g.rating - 1] = g._count;
      count += g._count;
      sum += g.rating * g._count;
    }
    return {
      received: {
        average: count ? Math.round((sum / count) * 10) / 10 : null,
        count,
        distribution,
      },
      givenCount,
      pending: pending.map((c) => ({
        contractId: c.id,
        title: c.job?.title ?? c.offer?.title ?? "Direct offer",
        counterpartName:
          side === "business"
            ? (c.creator.displayName ?? c.creator.username ?? "Creator")
            : (c.business.businessName ?? "Business"),
      })),
    };
  }

  private counterpart(r: ReviewRow, kind: "creator" | "business"): ReviewCounterpart {
    return kind === "creator"
      ? {
          profileId: r.creator.id,
          kind,
          name: r.creator.displayName ?? r.creator.username ?? "Creator",
          avatarUrl: this.media.publicUrl(r.creator.avatar as never),
          handle: r.creator.username,
        }
      : {
          profileId: r.business.id,
          kind,
          name: r.business.businessName ?? "Business",
          avatarUrl: this.media.publicUrl(r.business.logo as never),
          handle: r.business.slug,
        };
  }

  /** Business -> creator review; refreshes the creator's cached rating. */
  async reviewCreator(
    userId: string,
    contractId: string,
    input: ReviewCreatorInput,
  ): Promise<void> {
    const business = await this.prisma.businessProfile.findUnique({ where: { userId } });
    if (!business) throw contractNotFound();
    const contract = await this.prisma.contract.findFirst({
      where: { id: contractId, businessId: business.id },
    });
    if (!contract) throw contractNotFound();
    this.assertReviewable(contract.status);

    try {
      await this.prisma.contractReview.create({
        data: {
          contractId,
          creatorId: contract.creatorId,
          businessId: business.id,
          rating: input.rating,
          text: input.text,
        },
      });
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
        throw alreadyReviewed();
      }
      throw err;
    }
    await this.refreshCreatorRating(contract.creatorId);
  }

  /** Creator -> business review; refreshes the business's cached rating. */
  async reviewBusiness(
    userId: string,
    contractId: string,
    input: ReviewBusinessInput,
  ): Promise<void> {
    const creator = await this.prisma.creatorProfile.findUnique({ where: { userId } });
    if (!creator) throw contractNotFound();
    const contract = await this.prisma.contract.findFirst({
      where: { id: contractId, creatorId: creator.id },
    });
    if (!contract) throw contractNotFound();
    this.assertReviewable(contract.status);

    try {
      await this.prisma.businessReview.create({
        data: {
          contractId,
          creatorId: creator.id,
          businessId: contract.businessId,
          rating: input.rating,
          text: input.text,
        },
      });
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
        throw alreadyReviewed();
      }
      throw err;
    }
    await this.refreshBusinessRating(contract.businessId);
  }

  /** Both reviews of a contract, visible to either party. */
  async forContract(userId: string, contractId: string): Promise<ContractReviewsView> {
    const contract = await this.prisma.contract.findFirst({
      where: {
        id: contractId,
        OR: [{ business: { userId } }, { creator: { userId } }],
      },
      include: { review: true, businessReview: true },
    });
    if (!contract) throw contractNotFound();
    const pick = (r: { rating: number; text: string | null; createdAt: Date } | null) =>
      r ? { rating: r.rating, text: r.text, createdAt: r.createdAt.toISOString() } : null;
    return {
      contractId,
      ofCreator: pick(contract.review),
      ofBusiness: pick(contract.businessReview),
    };
  }

  private assertReviewable(status: string): void {
    if (!REVIEWABLE.has(status)) {
      throw new AppException(
        HttpStatus.UNPROCESSABLE_ENTITY,
        ErrorCode.CONTRACT_INVALID_STATUS,
        "You can review once the work is approved",
      );
    }
  }

  private async refreshCreatorRating(creatorId: string): Promise<void> {
    const agg = await this.prisma.contractReview.aggregate({
      where: { creatorId },
      _avg: { rating: true },
      _count: true,
    });
    await this.prisma.creatorProfile.update({
      where: { id: creatorId },
      data: { ratingAvg: agg._avg.rating ?? 0, ratingCount: agg._count },
    });
  }

  private async refreshBusinessRating(businessId: string): Promise<void> {
    const agg = await this.prisma.businessReview.aggregate({
      where: { businessId },
      _avg: { rating: true },
      _count: true,
    });
    await this.prisma.businessProfile.update({
      where: { id: businessId },
      data: { ratingAvg: agg._avg.rating ?? 0, ratingCount: agg._count },
    });
  }
}
