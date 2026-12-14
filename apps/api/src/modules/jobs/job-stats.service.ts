import { type JobStats } from "@aurevia/shared";
import { Injectable } from "@nestjs/common";
import { hmacHex } from "../../common/utils/crypto";
import { type RequestMeta } from "../../common/utils/request-meta";
import { ConfigService } from "../../config/config.service";
import { PrismaService } from "../../infra/prisma/prisma.service";

function startOfDayUTC(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

const EMPTY: JobStats = { views: 0, applications: 0, shortlisted: 0, hired: 0 };

/** Job page views (unique per viewer per day) and the business's per-job funnel numbers. */
@Injectable()
export class JobStatsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  /**
   * Count a view of a job page. Logged-in viewers are keyed by user id (so the same person on
   * two devices counts once a day); anonymous ones by an HMAC of IP + user agent. The owner's
   * own views never count. Never throws: a failed count must not fail the page.
   */
  async recordView(jobId: string, meta: RequestMeta, viewerUserId?: string): Promise<void> {
    if (viewerUserId) {
      const owner = await this.prisma.job.findUnique({
        where: { id: jobId },
        select: { business: { select: { userId: true } } },
      });
      if (owner?.business.userId === viewerUserId) return;
    }
    if (!viewerUserId && !meta.ip && !meta.userAgent) return;
    const secret = this.config.get("FIELD_ENCRYPTION_KEY");
    const viewerHash = viewerUserId
      ? hmacHex(secret, `user:${viewerUserId}`)
      : hmacHex(secret, `anon:${meta.ip ?? ""}:${meta.userAgent ?? ""}`);
    try {
      // The unique (jobId, viewerHash, day) is the dedup; skipDuplicates survives races.
      await this.prisma.jobView.createMany({
        data: [{ jobId, viewerHash, day: startOfDayUTC(new Date()) }],
        skipDuplicates: true,
      });
    } catch {
      // Ignore: counting is best-effort.
    }
  }

  async forJobs(jobIds: string[]): Promise<Map<string, JobStats>> {
    const stats = new Map<string, JobStats>(jobIds.map((id) => [id, { ...EMPTY }]));
    if (jobIds.length === 0) return stats;
    const [views, applications, hires] = await Promise.all([
      this.prisma.jobView.groupBy({
        by: ["jobId"],
        where: { jobId: { in: jobIds } },
        _count: { _all: true },
      }),
      this.prisma.jobApplication.groupBy({
        by: ["jobId", "status"],
        where: { jobId: { in: jobIds }, status: { not: "WITHDRAWN" } },
        _count: { _all: true },
      }),
      this.prisma.contract.groupBy({
        by: ["jobId"],
        where: { jobId: { in: jobIds } },
        _count: { _all: true },
      }),
    ]);
    for (const v of views) {
      const s = stats.get(v.jobId);
      if (s) s.views = v._count._all;
    }
    for (const a of applications) {
      const s = stats.get(a.jobId);
      if (!s) continue;
      s.applications += a._count._all;
      if (a.status === "SHORTLISTED") s.shortlisted += a._count._all;
    }
    for (const h of hires) {
      const s = h.jobId ? stats.get(h.jobId) : undefined;
      if (s) s.hired = h._count._all;
    }
    return stats;
  }

  async forJob(jobId: string): Promise<JobStats> {
    return (await this.forJobs([jobId])).get(jobId) ?? { ...EMPTY };
  }
}
