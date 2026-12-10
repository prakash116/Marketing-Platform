import {
  BUSINESS_DELETION,
  type BusinessDeletionBlockers,
  type BusinessDeletionStatus,
  type DeleteBusinessInput,
  ErrorCode,
} from "@aurevia/shared";
import { HttpStatus, Injectable, Logger } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { CacheKeys } from "../../common/cache-keys";
import { AppException } from "../../common/exceptions/app.exception";
import { PrismaService } from "../../infra/prisma/prisma.service";
import { RedisService } from "../../infra/redis/redis.service";
import { AuditService } from "../audit/audit.service";

const DAY_MS = 24 * 60 * 60 * 1000;
const ACTIVE_CONTRACT_STATUSES = [
  "AWAITING_PAYMENT",
  "PAYMENT_SUBMITTED",
  "ACTIVE",
  "DELIVERED",
  "REVISION_REQUESTED",
  "DISPUTED",
] as const;

const notFound = () =>
  new AppException(HttpStatus.NOT_FOUND, ErrorCode.PROFILE_NOT_FOUND, "Business profile not found");

/**
 * Soft delete with a 30-day restore window, then anonymisation. Financial records (contracts,
 * payments, invoices and the billing identity printed on invoices) are always kept.
 */
@Injectable()
export class BusinessDeletionService {
  private readonly logger = new Logger(BusinessDeletionService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly audit: AuditService,
  ) {}

  async status(userId: string): Promise<BusinessDeletionStatus> {
    const profile = await this.prisma.businessProfile.findUnique({ where: { userId } });
    if (!profile || profile.anonymizedAt) throw notFound();
    const blockers = await this.blockers(profile.id);
    return {
      canDelete: !profile.deletedAt && this.isClear(blockers),
      blockers,
      deletedAt: profile.deletedAt?.toISOString() ?? null,
      restoreBy: profile.deletedAt ? this.restoreBy(profile.deletedAt).toISOString() : null,
    };
  }

  async softDelete(userId: string, input: DeleteBusinessInput): Promise<BusinessDeletionStatus> {
    const profile = await this.prisma.businessProfile.findFirst({
      where: { userId, deletedAt: null },
    });
    if (!profile) throw notFound();

    const blockers = await this.blockers(profile.id);
    if (!this.isClear(blockers)) {
      throw new AppException(
        HttpStatus.CONFLICT,
        ErrorCode.ACCOUNT_DELETE_BLOCKED,
        "Finish or cancel your active work before deleting this business",
        { ...blockers },
      );
    }

    const now = new Date();
    await this.prisma.$transaction([
      // Open jobs nobody was hired for are closed so creators stop applying.
      this.prisma.job.updateMany({
        where: { businessId: profile.id, status: { in: ["DRAFT", "OPEN"] } },
        data: { status: "CLOSED" },
      }),
      this.prisma.offer.updateMany({
        where: { businessId: profile.id, status: "PENDING" },
        data: { status: "WITHDRAWN", respondedAt: now },
      }),
      this.prisma.businessProfile.update({
        where: { id: profile.id },
        data: { deletedAt: now, deleteReason: input.reason ?? null },
      }),
    ]);
    await this.audit.log({
      actorId: userId,
      action: "business.deleted",
      entity: "BusinessProfile",
      entityId: profile.id,
      data: { reason: input.reason ?? null },
    });
    await this.bust(profile.id, profile.slug);
    return this.status(userId);
  }

  async restore(userId: string): Promise<BusinessDeletionStatus> {
    const profile = await this.prisma.businessProfile.findUnique({ where: { userId } });
    if (!profile || !profile.deletedAt || profile.anonymizedAt) throw notFound();
    if (Date.now() > this.restoreBy(profile.deletedAt).getTime()) {
      throw new AppException(
        HttpStatus.GONE,
        ErrorCode.RESTORE_WINDOW_EXPIRED,
        "The 30-day restore window has passed",
      );
    }
    await this.prisma.businessProfile.update({
      where: { id: profile.id },
      data: { deletedAt: null, deleteReason: null },
    });
    await this.audit.log({
      actorId: userId,
      action: "business.restored",
      entity: "BusinessProfile",
      entityId: profile.id,
    });
    await this.bust(profile.id, profile.slug);
    return this.status(userId);
  }

  /**
   * Scrub profiles past the restore window. Keeps legal name, GSTIN and billing address because
   * issued invoices must stay reproducible; everything shown publicly or personal is cleared.
   */
  async anonymizeExpired(now = new Date()): Promise<{ anonymized: number }> {
    const cutoff = new Date(now.getTime() - BUSINESS_DELETION.restoreWindowDays * DAY_MS);
    const due = await this.prisma.businessProfile.findMany({
      where: { deletedAt: { lte: cutoff }, anonymizedAt: null },
      select: { id: true, slug: true },
    });
    for (const p of due) {
      await this.prisma.businessProfile.update({
        where: { id: p.id },
        data: {
          businessName: "Deleted business",
          slug: null,
          tagline: null,
          about: null,
          website: null,
          socials: Prisma.JsonNull,
          logoMediaId: null,
          coverMediaId: null,
          addressLine: null,
          invoiceEmail: null,
          languages: [],
          status: "SUSPENDED",
          anonymizedAt: now,
        },
      });
      await this.prisma.shortlist.deleteMany({ where: { businessId: p.id } });
      await this.bust(p.id, p.slug);
    }
    if (due.length) this.logger.log({ count: due.length }, "Businesses anonymised");
    return { anonymized: due.length };
  }

  private async blockers(businessId: string): Promise<BusinessDeletionBlockers> {
    const [jobsWithHires, activeContracts, pendingPayments] = await Promise.all([
      this.prisma.job.count({
        where: {
          businessId,
          status: { in: ["OPEN", "IN_PROGRESS"] },
          contracts: { some: {} },
        },
      }),
      this.prisma.contract.count({
        where: { businessId, status: { in: [...ACTIVE_CONTRACT_STATUSES] } },
      }),
      this.prisma.payment.count({ where: { payerBusinessId: businessId, status: "SUBMITTED" } }),
    ]);
    return { jobsWithHires, activeContracts, pendingPayments };
  }

  private isClear(b: BusinessDeletionBlockers): boolean {
    return b.jobsWithHires === 0 && b.activeContracts === 0 && b.pendingPayments === 0;
  }

  private restoreBy(deletedAt: Date): Date {
    return new Date(deletedAt.getTime() + BUSINESS_DELETION.restoreWindowDays * DAY_MS);
  }

  private async bust(businessId: string, slug: string | null): Promise<void> {
    const keys = [CacheKeys.businessDashboard(businessId)];
    if (slug) keys.push(CacheKeys.publicBusiness(slug));
    await this.redis.cacheDel(...keys);
    // Its jobs leave (or rejoin) the public board.
    await this.redis.bumpCacheVersion(CacheKeys.publicJobsVersion());
  }
}
