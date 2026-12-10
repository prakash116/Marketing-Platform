import { ContractStatus, NotificationType } from "@aurevia/shared";
import { Processor, WorkerHost } from "@nestjs/bullmq";
import { Injectable, Logger, type OnModuleInit } from "@nestjs/common";
import { InjectQueue } from "@nestjs/bullmq";
import { type Job, Queue } from "bullmq";
import { QUEUES } from "../../infra/queue/queue.constants";
import { PrismaService } from "../../infra/prisma/prisma.service";
import { AuditService } from "../audit/audit.service";
import { BusinessDeletionService } from "../business/business-deletion.service";
import { NotificationsService } from "../notifications/notifications.service";
import { assertTransition } from "./contract-state";
import { JOB_MATCH_JOB_NAME, JobMatchingService } from "./job-matching.service";

export const AUTO_APPROVE_JOB_NAME = "auto-approve-deliveries";
export const OFFER_EXPIRY_JOB_NAME = "expire-offers";
export const BUSINESS_ANONYMIZE_JOB_NAME = "anonymize-deleted-businesses";
/** TODO(deliveries) in sample.jobs.ts asked for 5 days; matched here. */
export const AUTO_APPROVE_AFTER_DAYS = 5;

/**
 * "Auto-approve after 5 days with a scheduled BullMQ job" (spec). A BullMQ *repeatable* job
 * on the shared `scheduled` queue, not `@Cron`: the API README's own scaling note says exactly
 * this — a `@Cron` handler runs once per API *process*, so with more than one instance the
 * same contract would be auto-approved (and paid out) more than once. A BullMQ repeatable job
 * runs once per *tick*, however many workers are listening, because they all pull from the
 * same queue.
 */
@Injectable()
export class AutoApproveScheduler implements OnModuleInit {
  constructor(@InjectQueue(QUEUES.SCHEDULED) private readonly queue: Queue) {}

  async onModuleInit(): Promise<void> {
    // `jobId` makes this idempotent: re-adding the same repeatable job on every app restart
    // does not create a second schedule.
    await this.queue.add(
      AUTO_APPROVE_JOB_NAME,
      {},
      { repeat: { every: 30 * 60 * 1000 }, jobId: AUTO_APPROVE_JOB_NAME },
    );
    await this.queue.add(
      OFFER_EXPIRY_JOB_NAME,
      {},
      { repeat: { every: 30 * 60 * 1000 }, jobId: OFFER_EXPIRY_JOB_NAME },
    );
    await this.queue.add(
      BUSINESS_ANONYMIZE_JOB_NAME,
      {},
      { repeat: { every: 24 * 60 * 60 * 1000 }, jobId: BUSINESS_ANONYMIZE_JOB_NAME },
    );
  }
}

@Processor(QUEUES.SCHEDULED)
export class ScheduledJobsProcessor extends WorkerHost {
  private readonly logger = new Logger(ScheduledJobsProcessor.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
    private readonly audit: AuditService,
    private readonly businessDeletion: BusinessDeletionService,
    private readonly jobMatching: JobMatchingService,
  ) {
    super();
  }

  async process(
    job: Job,
  ): Promise<
    { approved: number } | { expired: number } | { anonymized: number } | { notified: number }
  > {
    if (job.name === JOB_MATCH_JOB_NAME) {
      return this.jobMatching.notifyMatches((job.data as { jobId: string }).jobId);
    }
    if (job.name === OFFER_EXPIRY_JOB_NAME) return this.expireOffers();
    if (job.name === BUSINESS_ANONYMIZE_JOB_NAME) return this.businessDeletion.anonymizeExpired();
    if (job.name !== AUTO_APPROVE_JOB_NAME) return { approved: 0 };

    const cutoff = new Date(Date.now() - AUTO_APPROVE_AFTER_DAYS * 24 * 60 * 60 * 1000);
    const stale = await this.prisma.contract.findMany({
      where: { status: ContractStatus.DELIVERED, updatedAt: { lte: cutoff } },
      include: {
        job: { select: { title: true } },
        offer: { select: { title: true } },
        creator: { select: { userId: true } },
        business: { select: { userId: true } },
        deliveries: { orderBy: { createdAt: "desc" }, take: 1 },
      },
    });

    for (const contract of stale) {
      assertTransition(contract.status, ContractStatus.APPROVED);
      const latestDelivery = contract.deliveries[0];

      await this.prisma.$transaction([
        this.prisma.contract.update({
          where: { id: contract.id },
          data: { status: ContractStatus.APPROVED },
        }),
        ...(latestDelivery
          ? [
              this.prisma.delivery.update({
                where: { id: latestDelivery.id },
                data: { status: "APPROVED" },
              }),
            ]
          : []),
      ]);
      await this.audit.log({
        actorId: null,
        action: "contract.status_changed",
        entity: "Contract",
        entityId: contract.id,
        data: { from: contract.status, to: ContractStatus.APPROVED, reason: "auto-approved" },
      });
      await this.notifications.notify({
        userId: contract.creator.userId,
        type: NotificationType.WORK_APPROVED,
        title: "Your work was auto-approved",
        body: `"${contract.job?.title ?? "Direct offer"}" was automatically approved after ${AUTO_APPROVE_AFTER_DAYS} days with no response. Payout is on its way.`,
        link: "/creator/earnings",
      });
      await this.notifications.notify({
        userId: contract.business.userId,
        type: NotificationType.CONTRACT_AUTO_APPROVED,
        title: "Work auto-approved",
        body: `"${contract.job?.title ?? contract.offer?.title ?? "Direct offer"}" was approved automatically after ${AUTO_APPROVE_AFTER_DAYS} days without a review.`,
        link: `/business/contracts/${contract.id}`,
      });
      this.logger.log({ contractId: contract.id }, "Contract auto-approved");
    }

    return { approved: stale.length };
  }

  /** PENDING offers past expiresAt become EXPIRED (7-day window; see OFFER_LIMITS). */
  private async expireOffers(): Promise<{ expired: number }> {
    const res = await this.prisma.offer.updateMany({
      where: { status: "PENDING", expiresAt: { lte: new Date() } },
      data: { status: "EXPIRED", respondedAt: new Date() },
    });
    if (res.count) this.logger.log({ count: res.count }, "Offers expired");
    return { expired: res.count };
  }
}
