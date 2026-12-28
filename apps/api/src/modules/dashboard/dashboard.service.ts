import {
  type CreatorDashboard,
  type EarningsMonth,
  type PendingAction,
  PendingActionKind,
} from "@aurevia/shared";
import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../infra/prisma/prisma.service";
import { ChatService } from "../chat/chat.service";
import { CreatorsService } from "../creators/creators.service";
import { EarningsService } from "../payments/earnings.service";
import { JobsService } from "../jobs/jobs.service";
import { NotificationsService } from "../notifications/notifications.service";
import { ProfileViewsService } from "../profile-views/profile-views.service";

/** A contract due within this many hours shows up as a "due soon" pending action. */
const DUE_SOON_HOURS = 48;
const DAY_MS = 24 * 60 * 60 * 1000;
/** Contract statuses that count as finished work. */
const COMPLETED = ["APPROVED", "PAYOUT_PENDING", "PAID_OUT"] as const;
const ACTIVE = [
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

/** Percent change, or null when there is nothing to compare against. */
function changePercent(current: number, previous: number): number | null {
  if (previous === 0) return current === 0 ? 0 : null;
  return Math.round(((current - previous) / previous) * 100);
}

@Injectable()
export class DashboardService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly creators: CreatorsService,
    private readonly jobs: JobsService,
    private readonly chat: ChatService,
    private readonly notifications: NotificationsService,
    private readonly earnings: EarningsService,
    private readonly profileViews: ProfileViewsService,
  ) {}

  async get(userId: string): Promise<CreatorDashboard> {
    const creator = await this.creators.findProfile(userId);

    const [
      core,
      jobsForYou,
      views,
      applicationsSent,
      activeJobs,
      earningsSummary,
      pendingActions,
      messagesPage,
      notificationsPage,
      me,
      clients,
      projectCounts,
      earningsByMonth,
      viewsSeries,
      unreadMessages,
      unreadNotifications,
    ] = await Promise.all([
      this.creatorCore(userId),
      this.jobs.jobsForYou(userId, 5),
      this.profileViews.last30DaysWithChange(creator.id),
      this.prisma.jobApplication.count({
        where: { creatorId: creator.id, status: { not: "WITHDRAWN" } },
      }),
      this.prisma.contract.count({
        where: {
          creatorId: creator.id,
          status: { notIn: ["PAID_OUT", "CANCELLED", "DISPUTED", "REFUNDED"] },
        },
      }),
      this.earnings.summary(userId),
      this.pendingActions(creator.id),
      this.chat.list(userId, { limit: 3, filter: "all" }),
      this.notifications.list(userId, { limit: 5 }),
      this.creators.getMe(userId),
      this.clients(creator.id),
      this.projectCounts(creator.id),
      this.earningsByMonth(creator.id),
      this.viewsSeries(creator.id),
      this.chat.unreadTotal(userId),
      this.notifications.unreadCount(userId),
    ]);

    if (!me.payout) {
      pendingActions.push({
        kind: PendingActionKind.MISSING_PAYOUT,
        jobTitle: "",
        dueAt: null,
        link: "/creator/earnings",
      });
    }
    const next = me.missingItems[0];

    return {
      ...core,
      stats: {
        profileViews30d: views.count,
        profileViewsChangePercent: views.changePercent,
        applicationsSent,
        activeJobs,
        earningsThisMonthPaise: earningsSummary.paidThisMonthPaise,
        clientsCount: clients.total,
        clientsChangePercent: changePercent(clients.last30, clients.previous30),
        projects: projectCounts,
        pendingPaise: earningsSummary.pendingPaise,
        lifetimeEarnedPaise: earningsSummary.lifetimeNetPaise,
        unreadMessages,
        unreadNotifications: unreadNotifications.count,
      },
      hero: {
        avatarUrl: me.avatar?.url ?? null,
        coverUrl: me.cover?.url ?? null,
        city: me.city?.name ?? null,
        totalFollowers: me.totalFollowers,
        platformsCount: me.platforms.length,
        nextStep: next ? { label: next.label, section: next.section } : null,
      },
      earningsByMonth,
      viewsSeries,
      jobsForYou,
      pendingActions,
      recentMessages: messagesPage.items,
      recentNotifications: notificationsPage.items,
    };
  }

  /** Distinct clients overall, plus first-contract counts for the trend. */
  private async clients(creatorId: string) {
    const firsts = await this.prisma.contract.groupBy({
      by: ["businessId"],
      where: { creatorId },
      _min: { createdAt: true },
    });
    const now = Date.now();
    let last30 = 0;
    let previous30 = 0;
    for (const row of firsts) {
      const at = row._min.createdAt?.getTime() ?? 0;
      if (at >= now - 30 * DAY_MS) last30 += 1;
      else if (at >= now - 60 * DAY_MS) previous30 += 1;
    }
    return { total: firsts.length, last30, previous30 };
  }

  private async projectCounts(creatorId: string) {
    const rows = await this.prisma.contract.groupBy({
      by: ["status"],
      where: { creatorId },
      _count: { _all: true },
    });
    let active = 0;
    let completed = 0;
    let total = 0;
    for (const row of rows) {
      total += row._count._all;
      if ((ACTIVE as readonly string[]).includes(row.status)) active += row._count._all;
      if ((COMPLETED as readonly string[]).includes(row.status)) completed += row._count._all;
    }
    return { active, completed, total };
  }

  /** Last 6 IST months: net paid by payout date, pending by approval (contract update) date. */
  private async earningsByMonth(creatorId: string): Promise<EarningsMonth[]> {
    const months: EarningsMonth[] = [];
    const cursor = new Date(Date.now() + IST_OFFSET_MS);
    cursor.setUTCDate(1);
    for (let i = 5; i >= 0; i -= 1) {
      const d = new Date(Date.UTC(cursor.getUTCFullYear(), cursor.getUTCMonth() - i, 1));
      months.push({ month: d.toISOString().slice(0, 7), paidPaise: 0, pendingPaise: 0 });
    }
    const first = months[0]?.month ?? istMonth(new Date());
    const since = new Date(new Date(`${first}-01T00:00:00Z`).getTime() - IST_OFFSET_MS);
    const [payouts, pending] = await Promise.all([
      this.prisma.payout.findMany({
        where: { creatorId, status: "PAID", paidAt: { gte: since } },
        select: { netPaise: true, paidAt: true },
      }),
      this.prisma.contract.findMany({
        where: {
          creatorId,
          status: { in: ["APPROVED", "PAYOUT_PENDING"] },
          updatedAt: { gte: since },
        },
        select: { agreedPaise: true, updatedAt: true },
      }),
    ]);
    const byMonth = new Map(months.map((m) => [m.month, m]));
    for (const p of payouts) {
      const m = p.paidAt && byMonth.get(istMonth(p.paidAt));
      if (m) m.paidPaise += p.netPaise;
    }
    for (const c of pending) {
      const m = byMonth.get(istMonth(c.updatedAt));
      if (m) m.pendingPaise += c.agreedPaise;
    }
    return months;
  }

  /** Daily unique profile views, last 30 days, oldest first. */
  private async viewsSeries(creatorId: string): Promise<number[]> {
    const today = new Date(Date.now() + IST_OFFSET_MS);
    const start = new Date(
      Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() - 29),
    );
    const rows = await this.prisma.profileView.groupBy({
      by: ["day"],
      where: { creatorId, day: { gte: start } },
      _count: { _all: true },
    });
    const series = Array.from({ length: 30 }, () => 0);
    for (const row of rows) {
      const index = Math.round((row.day.getTime() - start.getTime()) / DAY_MS);
      if (index >= 0 && index < 30) series[index] = row._count._all;
    }
    return series;
  }

  private async creatorCore(userId: string) {
    const dashboard = await this.creators.getMe(userId);
    return {
      displayName: dashboard.displayName,
      username: dashboard.username,
      completionPercent: dashboard.completionPercent,
      missingItems: dashboard.missingItems,
      verificationStatus: dashboard.verificationStatus,
      verificationReason:
        dashboard.verification?.status === "REJECTED" ? dashboard.verification.reviewReason : null,
      status: dashboard.status,
      portfolioUrl: dashboard.portfolioUrl,
    };
  }

  private async pendingActions(creatorId: string): Promise<PendingAction[]> {
    const dueSoonBy = new Date(Date.now() + DUE_SOON_HOURS * 60 * 60 * 1000);

    const [invites, revisions, dueSoon] = await Promise.all([
      this.prisma.jobInvite.findMany({
        where: { creatorId, status: "PENDING" },
        include: { job: { select: { title: true } } },
        take: 5,
      }),
      this.prisma.contract.findMany({
        where: { creatorId, status: "REVISION_REQUESTED" },
        include: { job: { select: { title: true } } },
        take: 5,
      }),
      this.prisma.contract.findMany({
        where: { creatorId, status: "ACTIVE", deliverBy: { lte: dueSoonBy } },
        include: { job: { select: { title: true } } },
        take: 5,
      }),
    ]);

    const actions: PendingAction[] = [
      ...invites.map((i) => ({
        kind: PendingActionKind.INVITE,
        jobTitle: i.job?.title ?? "Direct offer",
        dueAt: null,
        link: "/creator/jobs/invites",
      })),
      ...revisions.map((c) => ({
        kind: PendingActionKind.REVISION_REQUESTED,
        jobTitle: c.job?.title ?? "Direct offer",
        dueAt: c.deliverBy.toISOString(),
        link: `/creator/work/${c.id}`,
      })),
      ...dueSoon.map((c) => ({
        kind: PendingActionKind.DELIVERY_DUE_SOON,
        jobTitle: c.job?.title ?? "Direct offer",
        dueAt: c.deliverBy.toISOString(),
        link: `/creator/work/${c.id}`,
      })),
    ];
    return actions;
  }
}
