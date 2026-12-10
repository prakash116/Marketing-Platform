import {
  type ContractReviewsView,
  ContractStatus,
  ErrorCode,
  type ReviewBusinessInput,
  type ReviewCreatorInput,
} from "@aurevia/shared";
import { HttpStatus, Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { AppException } from "../../common/exceptions/app.exception";
import { PrismaService } from "../../infra/prisma/prisma.service";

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
  constructor(private readonly prisma: PrismaService) {}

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
