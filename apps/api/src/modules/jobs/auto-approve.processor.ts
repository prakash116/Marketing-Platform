import { ContractStatus, NotificationType } from "@aurevia/shared";
import { Processor, WorkerHost } from "@nestjs/bullmq";
import { Injectable, Logger, type OnModuleInit } from "@nestjs/common";
import { InjectQueue } from "@nestjs/bullmq";
import { type Job, Queue } from "bullmq";
import { QUEUES } from "../../infra/queue/queue.constants";
import { PrismaService } from "../../infra/prisma/prisma.service";
import { AuditService } from "../audit/audit.service";
import { NotificationsService } from "../notifications/notifications.service";
import { assertTransition } from "./contract-state";

export const AUTO_APPROVE_JOB_NAME = "auto-approve-deliveries";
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
  }
}

@Processor(QUEUES.SCHEDULED)
export class ScheduledJobsProcessor extends WorkerHost {
  private readonly logger = new Logger(ScheduledJobsProcessor.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
    private readonly audit: AuditService,
  ) {
    super();
  }

  async process(job: Job): Promise<{ approved: number }> {
    if (job.name !== AUTO_APPROVE_JOB_NAME) return { approved: 0 };

    const cutoff = new Date(Date.now() - AUTO_APPROVE_AFTER_DAYS * 24 * 60 * 60 * 1000);
    const stale = await this.prisma.contract.findMany({
      where: { status: ContractStatus.DELIVERED, updatedAt: { lte: cutoff } },
      include: {
        job: { select: { title: true } },
        creator: { select: { userId: true } },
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
        body: `"${contract.job.title}" was automatically approved after ${AUTO_APPROVE_AFTER_DAYS} days with no response. Payout is on its way.`,
        link: "/creator/earnings",
      });
      this.logger.log({ contractId: contract.id }, "Contract auto-approved");
    }

    return { approved: stale.length };
  }
}
