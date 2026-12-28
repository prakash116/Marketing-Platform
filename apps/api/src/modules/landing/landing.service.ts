import {
  type FeaturedReview,
  type PublicPricing,
  type PublicStats,
  type Testimonial,
} from "@aurevia/shared";
import { Injectable } from "@nestjs/common";
import { CacheKeys, CacheTtl } from "../../common/cache-keys";
import { PrismaService } from "../../infra/prisma/prisma.service";
import { RedisService } from "../../infra/redis/redis.service";
import { SettingsService } from "../../infra/settings/settings.service";
import { MediaService } from "../media/media.service";

/**
 * Read-only rows for the landing page. Everything here is public by construction: counts,
 * reviews the creator agreed to feature, and testimonials (sample ones flagged as such). Nothing private (phones,
 * emails, addresses, payment proofs) is ever selected. Cached by TTL only.
 */
@Injectable()
export class LandingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly media: MediaService,
    private readonly settings: SettingsService,
  ) {}

  /** Current fee percentages for /pricing. Only rates, never amounts. */
  pricing(): Promise<PublicPricing> {
    return this.redis.cacheWrap(CacheKeys.publicPricing(), CacheTtl.publicPricing, () =>
      this.settings.paymentRates(),
    );
  }

  /** Live counters, stamped with when they were computed (the cache serves them for a while).
   *  The paid-out figure is the sum of payouts marked PAID, in paise. */
  stats(): Promise<PublicStats> {
    return this.redis.cacheWrap(CacheKeys.publicStats(), CacheTtl.publicStats, async () => {
      const [creators, businesses, jobsPosted, paidOut] = await this.prisma.$transaction([
        this.prisma.creatorProfile.count({
          where: { status: "ACTIVE", username: { not: null }, user: { deletedAt: null } },
        }),
        this.prisma.businessProfile.count({
          where: { status: "ACTIVE", slug: { not: null }, deletedAt: null },
        }),
        this.prisma.job.count({ where: { status: { not: "DRAFT" } } }),
        this.prisma.payout.aggregate({ where: { status: "PAID" }, _sum: { netPaise: true } }),
      ]);
      return {
        creators,
        businesses,
        jobsPosted,
        paidOutPaise: paidOut._sum.netPaise ?? 0,
        asOf: new Date().toISOString(),
      };
    });
  }

  /** 5-star business → creator reviews with text that the creator agreed to feature. */
  featuredReviews(limit: number): Promise<FeaturedReview[]> {
    return this.redis.cacheWrap(
      CacheKeys.featuredReviews(limit),
      CacheTtl.featuredReviews,
      async () => {
        const rows = await this.prisma.contractReview.findMany({
          where: {
            featuredConsent: true,
            rating: 5,
            text: { not: null },
            creator: { status: "ACTIVE", user: { deletedAt: null } },
            business: { deletedAt: null },
          },
          include: {
            creator: { include: { avatar: true } },
            business: { include: { logo: true } },
          },
          orderBy: [{ createdAt: "desc" }, { id: "asc" }],
          take: limit,
        });
        return rows.map((r) => ({
          id: r.id,
          rating: r.rating,
          text: r.text ?? "",
          createdAt: r.createdAt.toISOString(),
          creator: {
            name: r.creator.displayName ?? r.creator.username ?? "Creator",
            username: r.creator.username,
            avatarUrl: this.media.publicUrl(r.creator.avatar),
          },
          business: {
            name: r.business.businessName ?? "Business",
            slug: r.business.status === "ACTIVE" ? r.business.slug : null,
            logoUrl: this.media.publicUrl(r.business.logo),
          },
        }));
      },
    );
  }

  /** Published testimonials in display order. */
  testimonials(): Promise<Testimonial[]> {
    return this.redis.cacheWrap(CacheKeys.testimonials(), CacheTtl.testimonials, async () => {
      const rows = await this.prisma.testimonial.findMany({
        where: { isPublished: true },
        include: { avatar: true },
        orderBy: [{ order: "asc" }, { createdAt: "asc" }],
      });
      return rows.map((t) => ({
        id: t.id,
        name: t.name,
        role: t.role,
        business: t.business,
        city: t.city,
        quote: t.quote,
        rating: t.rating,
        avatarUrl: this.media.publicUrl(t.avatar),
        isSample: t.isSample,
      }));
    });
  }
}
