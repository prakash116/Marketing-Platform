import { Injectable } from "@nestjs/common";
import { hmacHex } from "../../common/utils/crypto";
import { type RequestMeta } from "../../common/utils/request-meta";
import { ConfigService } from "../../config/config.service";
import { PrismaService } from "../../infra/prisma/prisma.service";

const DAY_MS = 86_400_000;

function startOfDayUTC(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

/**
 * Counts one view per viewer per day on a public creator profile. `viewerHash` is an HMAC of
 * IP + user agent — the raw IP is never stored, matching the spec's own wording ("hash of IP +
 * UA, no raw IP stored").
 */
@Injectable()
export class ProfileViewsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  /** No-op (and no error) for a creator viewing their own profile, or a request with neither
   *  an IP nor a user agent to hash (nothing to deduplicate against). */
  async record(creatorId: string, meta: RequestMeta, viewerUserId?: string): Promise<void> {
    if (viewerUserId) {
      const creator = await this.prisma.creatorProfile.findUnique({
        where: { id: creatorId },
        select: { userId: true },
      });
      if (creator?.userId === viewerUserId) return;
    }
    if (!meta.ip && !meta.userAgent) return;

    const viewerHash = this.hashViewer(meta);
    const day = startOfDayUTC(new Date());
    // The unique constraint on (creatorId, viewerHash, day) is the actual dedup; a duplicate
    // insert is expected and harmless, so this is an upsert with a no-op update, not an error path.
    await this.prisma.profileView.upsert({
      where: { creatorId_viewerHash_day: { creatorId, viewerHash, day } },
      create: { creatorId, viewerHash, day },
      update: {},
    });
  }

  async countInRange(creatorId: string, daysAgoStart: number, daysAgoEnd: number): Promise<number> {
    const now = Date.now();
    return this.prisma.profileView.count({
      where: {
        creatorId,
        day: {
          gte: new Date(now - daysAgoStart * DAY_MS),
          lt: new Date(now - daysAgoEnd * DAY_MS),
        },
      },
    });
  }

  /** `{ last30, changePercent }` vs the 30 days before that. `changePercent` is null when
   *  there is no prior-period data to compare against (division by zero is not "0% up"). */
  async last30DaysWithChange(
    creatorId: string,
  ): Promise<{ count: number; changePercent: number | null }> {
    const [last30, previous30] = await Promise.all([
      this.countInRange(creatorId, 30, 0),
      this.countInRange(creatorId, 60, 30),
    ]);
    const changePercent =
      previous30 === 0 ? null : Math.round(((last30 - previous30) / previous30) * 100);
    return { count: last30, changePercent };
  }

  private hashViewer(meta: RequestMeta): string {
    const secret = this.config.get("FIELD_ENCRYPTION_KEY");
    return hmacHex(secret, `${meta.ip ?? ""}:${meta.userAgent ?? ""}`);
  }
}
