import {
  type BusinessDashboard,
  type BusinessDashboardTrends,
  type BusinessPendingAction,
  BusinessPendingActionKind,
  type SpendMonth,
  creatorSearchQuerySchema,
} from "@aurevia/shared";
import { Injectable } from "@nestjs/common";
import { CacheKeys, CacheTtl } from "../../common/cache-keys";
import { PrismaService } from "../../infra/prisma/prisma.service";
import { RedisService } from "../../infra/redis/redis.service";
import { BusinessService } from "../business/business.service";
import { ChatService } from "../chat/chat.service";
import { CreatorSearchService } from "../creators/creator-search.service";
import { NotificationsService } from "../notifications/notifications.service";

const ACTIVE_STATUSES = [
  "AWAITING_PAYMENT",
  "PAYMENT_SUBMITTED",
  "ACTIVE",
  "DELIVERED",
  "REVISION_REQUESTED",
] as const;

const IST_OFFSET_MS = 330 * 60 * 1000;

/** `YYYY-MM` of a date in Asia/Kolkata. */
function istMonth(date: Date): string {
  return new Date(date.getTime() + IST_OFFSET_MS).toISOString().slice(0, 7);
}

/** The cached part of the dashboard: everything except per-request unread counts. */
type CachedDashboard = Omit<BusinessDashboard, "stats"> & {
  stats: Omit<BusinessDashboard["stats"], "unreadMessages" | "unreadNotifications">;
};

@Injectable()
export class BusinessDashboardService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly business: BusinessService,
    private readonly chat: ChatService,
    private readonly notifications: NotificationsService,
    private readonly creatorSearch: CreatorSearchService,
  ) {}

  async get(userId: string): Promise<BusinessDashboard> {
    const profile = await this.business.findProfile(userId);
    const key = CacheKeys.businessDashboard(profile.id);
    let cached = await this.redis.cacheGet<CachedDashboard>(key);
    if (!cached) {
      cached = await this.build(userId, profile.id);
      await this.redis.cacheSet(key, cached, CacheTtl.businessDashboard);
    }
    const [unreadMessages, unreadNotifications] = await Promise.all([
      this.chat.unreadTotal(userId),
      this.notifications.unreadCount(userId),
    ]);
    return {
      ...cached,
      stats: {
        ...cached.stats,
        unreadMessages,
        unreadNotifications: unreadNotifications.count,
      },
    };
  }

  /** Drops the cached dashboard; call after writes that change its numbers. */
  async bust(businessId: string): Promise<void> {
    await this.redis.cacheDel(CacheKeys.businessDashboard(businessId));
  }

  private async build(userId: string, businessId: string): Promise<CachedDashboard> {
    const profile = await this.prisma.businessProfile.findUniqueOrThrow({
      where: { id: businessId },
    });

    const [
      openJobs,
      activeContracts,
      distinctCreators,
      spend,
      pendingPayments,
      applicationsToReview,
      connections,
      spendByMonth,
      pendingActions,
      messagesPage,
      notificationsPage,
      recommendedCreators,
      trends,
    ] = await Promise.all([
      this.prisma.job.count({ where: { businessId, status: "OPEN" } }),
      this.prisma.contract.count({
        where: { businessId, status: { in: [...ACTIVE_STATUSES] } },
      }),
      this.prisma.contract.groupBy({ by: ["creatorId"], where: { businessId } }),
      this.spendTotals(businessId),
      this.prisma.contract.count({ where: { businessId, status: "AWAITING_PAYMENT" } }),
      this.prisma.jobApplication.count({
        where: { job: { businessId }, status: "APPLIED" },
      }),
      this.prisma.connection.count({
        where: { status: "ACCEPTED", OR: [{ requesterId: userId }, { addresseeId: userId }] },
      }),
      this.spendByMonth(businessId),
      this.pendingActions(userId, businessId),
      this.chat.list(userId, { limit: 3, filter: "all" }),
      this.notifications.list(userId, { limit: 5 }),
      this.recommendedCreators(profile.cityId, profile.categoryId),
      this.trends(businessId),
    ]);

    return {
      businessName: profile.businessName,
      slug: profile.slug,
      accountType: profile.accountType,
      completionPercent: profile.completionPercent,
      verificationStatus: profile.verificationStatus,
      status: profile.status,
      stats: {
        openJobs,
        activeContracts,
        creatorsHired: distinctCreators.length,
        spendThisMonthPaise: spend.thisMonthPaise,
        lifetimeSpendPaise: spend.lifetimePaise,
        pendingPayments,
        applicationsToReview,
        connections,
      },
      trends,
      spendByMonth,
      pendingActions,
      recentMessages: messagesPage.items,
      recentNotifications: notificationsPage.items,
      recommendedCreators,
    };
  }

  /** Verified payments only; "this month" in Asia/Kolkata. */
  private async spendTotals(businessId: string) {
    const payments = await this.prisma.payment.findMany({
      where: { payerBusinessId: businessId, status: "VERIFIED" },
      select: { totalPaise: true, updatedAt: true },
    });
    const month = istMonth(new Date());
    let thisMonthPaise = 0;
    let lifetimePaise = 0;
    for (const p of payments) {
      lifetimePaise += p.totalPaise;
      if (istMonth(p.updatedAt) === month) thisMonthPaise += p.totalPaise;
    }
    return { thisMonthPaise, lifetimePaise };
  }

  /** Last 30 days vs the 30 days before, for the stat tiles. */
  private async trends(businessId: string): Promise<BusinessDashboardTrends> {
    const now = Date.now();
    const day = 24 * 60 * 60 * 1000;
    const windows = [
      { gte: new Date(now - 30 * day) },
      { gte: new Date(now - 60 * day), lt: new Date(now - 30 * day) },
    ] as const;
    const pair = async (count: (range: { gte: Date; lt?: Date }) => Promise<number>) => {
      const [current, previous] = await Promise.all(windows.map((w) => count(w)));
      return { current: current ?? 0, previous: previous ?? 0 };
    };
    const [jobsPosted, applicationsReceived, contractsStarted, spendPaise] = await Promise.all([
      pair((createdAt) =>
        this.prisma.job.count({ where: { businessId, status: { not: "DRAFT" }, createdAt } }),
      ),
      pair((createdAt) =>
        this.prisma.jobApplication.count({ where: { job: { businessId }, createdAt } }),
      ),
      pair((createdAt) => this.prisma.contract.count({ where: { businessId, createdAt } })),
      pair(async (updatedAt) => {
        const sum = await this.prisma.payment.aggregate({
          where: { payerBusinessId: businessId, status: "VERIFIED", updatedAt },
          _sum: { totalPaise: true },
        });
        return sum._sum.totalPaise ?? 0;
      }),
    ]);
    return { jobsPosted, applicationsReceived, contractsStarted, spendPaise };
  }

  /** Last 12 IST months of verified payments, oldest first. */
  private async spendByMonth(businessId: string): Promise<SpendMonth[]> {
    const months: SpendMonth[] = [];
    const now = new Date(Date.now() + IST_OFFSET_MS);
    for (let i = 11; i >= 0; i -= 1) {
      const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
      months.push({ month: d.toISOString().slice(0, 7), spendPaise: 0 });
    }
    const first = months[0]?.month ?? istMonth(new Date());
    const since = new Date(new Date(`${first}-01T00:00:00Z`).getTime() - IST_OFFSET_MS);
    const payments = await this.prisma.payment.findMany({
      where: { payerBusinessId: businessId, status: "VERIFIED", updatedAt: { gte: since } },
      select: { totalPaise: true, updatedAt: true },
    });
    const byMonth = new Map(months.map((m) => [m.month, m]));
    for (const p of payments) {
      const m = byMonth.get(istMonth(p.updatedAt));
      if (m) m.spendPaise += p.totalPaise;
    }
    return months;
  }

  private async pendingActions(
    userId: string,
    businessId: string,
  ): Promise<BusinessPendingAction[]> {
    const [applications, awaitingPayment, deliveries, offers, connectionRequests] =
      await Promise.all([
        this.prisma.job.findMany({
          where: { businessId, status: "OPEN", applications: { some: { status: "APPLIED" } } },
          select: { id: true, title: true },
          take: 5,
        }),
        this.prisma.contract.findMany({
          where: { businessId, status: "AWAITING_PAYMENT" },
          include: {
            job: { select: { title: true } },
            offer: { select: { title: true } },
            payments: { where: { status: "REJECTED" }, take: 1 },
          },
          take: 5,
        }),
        this.prisma.contract.findMany({
          where: { businessId, status: "DELIVERED" },
          include: { job: { select: { title: true } }, offer: { select: { title: true } } },
          take: 5,
        }),
        this.prisma.offer.findMany({
          where: { businessId, status: "PENDING" },
          select: { id: true, title: true, expiresAt: true },
          take: 5,
        }),
        this.prisma.connection.findMany({
          where: { addresseeId: userId, status: "PENDING" },
          include: { requester: { select: { creatorProfile: { select: { displayName: true } } } } },
          take: 5,
        }),
      ]);

    const title = (c: { job: { title: string } | null; offer: { title: string } | null }) =>
      c.job?.title ?? c.offer?.title ?? "Direct offer";

    return [
      ...applications.map((j) => ({
        kind: BusinessPendingActionKind.APPLICATIONS_TO_REVIEW,
        title: j.title,
        dueAt: null,
        link: `/business/jobs/${j.id}/applicants`,
      })),
      ...awaitingPayment.map((c) => ({
        kind:
          c.payments.length > 0
            ? BusinessPendingActionKind.PAYMENT_REJECTED
            : BusinessPendingActionKind.PAYMENT_TO_SUBMIT,
        title: title(c),
        dueAt: null,
        link: `/business/contracts/${c.id}/payment`,
      })),
      ...deliveries.map((c) => ({
        kind: BusinessPendingActionKind.DELIVERY_TO_REVIEW,
        title: title(c),
        dueAt: c.deliverBy.toISOString(),
        link: `/business/contracts/${c.id}`,
      })),
      ...offers.map((o) => ({
        kind: BusinessPendingActionKind.OFFER_AWAITING_REPLY,
        title: o.title,
        dueAt: o.expiresAt?.toISOString() ?? null,
        link: "/business/offers",
      })),
      ...connectionRequests.map((r) => ({
        kind: BusinessPendingActionKind.CONNECTION_REQUEST,
        title: r.requester.creatorProfile?.displayName ?? "A creator",
        dueAt: null,
        link: "/business/connections",
      })),
    ];
  }

  private async recommendedCreators(cityId: string | null, categoryId: string | null) {
    const query = creatorSearchQuerySchema.parse({
      ...(cityId ? { cityId } : {}),
      ...(categoryId ? { categoryId } : {}),
      limit: 6,
    });
    const page = await this.creatorSearch.search(query);
    return page.items;
  }
}
