import { NotificationType } from "@aurevia/shared";
import { InjectQueue } from "@nestjs/bullmq";
import { Injectable, Logger } from "@nestjs/common";
import { Queue } from "bullmq";
import { QUEUES } from "../../infra/queue/queue.constants";
import { PrismaService } from "../../infra/prisma/prisma.service";
import { NotificationsService } from "../notifications/notifications.service";
import { creatorsMatchingJob } from "./job-matching";

export const JOB_MATCH_JOB_NAME = "job-match";
/** Cap per published job so one broad job cannot fan out to the whole creator base. */
const MAX_ALERTS_PER_JOB = 500;
const IST_OFFSET_MS = 330 * 60 * 1000;

@Injectable()
export class JobMatchingService {
  private readonly logger = new Logger(JobMatchingService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
    @InjectQueue(QUEUES.SCHEDULED) private readonly queue: Queue,
  ) {}

  /** Queue the alerts for a just-published job; the fixed jobId makes repeats a no-op. */
  async enqueue(jobId: string): Promise<void> {
    await this.queue.add(
      JOB_MATCH_JOB_NAME,
      { jobId },
      { jobId: `${JOB_MATCH_JOB_NAME}-${jobId}`, removeOnComplete: true, removeOnFail: 100 },
    );
  }

  /** In-app JOB_MATCH for every matching creator; at most one match email per creator per day. */
  async notifyMatches(jobId: string): Promise<{ notified: number }> {
    const job = await this.prisma.job.findFirst({
      where: { id: jobId, status: "OPEN", applyBy: { gt: new Date() } },
      include: { business: { select: { businessName: true } } },
    });
    if (!job) return { notified: 0 };

    const creators = await this.prisma.creatorProfile.findMany({
      where: {
        ...creatorsMatchingJob(job),
        jobApplications: { none: { jobId } },
      },
      select: { id: true, userId: true },
      orderBy: { totalFollowers: "desc" },
      take: MAX_ALERTS_PER_JOB,
    });

    // Idempotent under retries: skip anyone already alerted about this job.
    const link = `/creator/jobs/${job.id}`;
    const already = new Set(
      (
        await this.prisma.notification.findMany({
          where: {
            type: NotificationType.JOB_MATCH,
            link,
            userId: { in: creators.map((c) => c.userId) },
          },
          select: { userId: true },
        })
      ).map((n) => n.userId),
    );
    const fresh = creators.filter((c) => !already.has(c.userId));

    const day = new Date(Date.now() + IST_OFFSET_MS).toISOString().slice(0, 10);
    for (const c of fresh) {
      await this.notifications.notify({
        userId: c.userId,
        type: NotificationType.JOB_MATCH,
        title: "A new job matches your profile",
        body: `${job.business.businessName ?? "A business"} posted "${job.title}".`,
        link,
        emailOncePer: { key: `job-match:${c.id}:${day}`, ttlSeconds: 24 * 60 * 60 },
      });
    }
    if (fresh.length) {
      this.logger.log({ jobId, notified: fresh.length }, "Job match alerts sent");
    }
    return { notified: fresh.length };
  }
}
