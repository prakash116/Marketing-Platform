import { type CreatorDashboard, type PendingAction, PendingActionKind } from "@aurevia/shared";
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
    ] = await Promise.all([
      this.creatorCore(userId),
      this.jobs.jobsForYou(userId, 5),
      this.profileViews.last30DaysWithChange(creator.id),
      this.prisma.jobApplication.count({
        where: { creatorId: creator.id, status: { not: "WITHDRAWN" } },
      }),
      this.prisma.contract.count({
        where: { creatorId: creator.id, status: { notIn: ["PAID_OUT", "CANCELLED", "DISPUTED"] } },
      }),
      this.earnings.summary(userId),
      this.pendingActions(creator.id),
      this.chat.list(userId, { limit: 3 }),
      this.notifications.list(userId, { limit: 5 }),
    ]);

    return {
      ...core,
      stats: {
        profileViews30d: views.count,
        profileViewsChangePercent: views.changePercent,
        applicationsSent,
        activeJobs,
        earningsThisMonthPaise: earningsSummary.paidThisMonthPaise,
      },
      jobsForYou,
      pendingActions,
      recentMessages: messagesPage.items,
      recentNotifications: notificationsPage.items,
    };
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
        jobTitle: i.job.title,
        dueAt: null,
        link: "/creator/jobs/invites",
      })),
      ...revisions.map((c) => ({
        kind: PendingActionKind.REVISION_REQUESTED,
        jobTitle: c.job.title,
        dueAt: c.deliverBy.toISOString(),
        link: `/creator/work/${c.id}`,
      })),
      ...dueSoon.map((c) => ({
        kind: PendingActionKind.DELIVERY_DUE_SOON,
        jobTitle: c.job.title,
        dueAt: c.deliverBy.toISOString(),
        link: `/creator/work/${c.id}`,
      })),
    ];
    return actions;
  }
}
