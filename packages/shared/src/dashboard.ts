import type { ConversationListItem } from "./chat";
import type { CreatorDashboardCore } from "./creator";
import type { JobListItem } from "./jobs";
import type { NotificationView } from "./notifications";

export interface DashboardStats {
  /** Views in the last 30 days. */
  profileViews30d: number;
  /** vs the 30 days before that; `null` when there is no prior-period data to compare. */
  profileViewsChangePercent: number | null;
  applicationsSent: number;
  activeJobs: number;
  earningsThisMonthPaise: number;
  /** Distinct businesses with at least one contract. */
  clientsCount: number;
  /** New clients in the last 30 days vs the 30 before (null = no prior data). */
  clientsChangePercent: number | null;
  projects: { active: number; completed: number; total: number };
  /** Approved but not yet paid out (gross agreed amount). */
  pendingPaise: number;
  lifetimeEarnedPaise: number;
  unreadMessages: number;
  unreadNotifications: number;
}

export interface DashboardHero {
  avatarUrl: string | null;
  coverUrl: string | null;
  city: string | null;
  totalFollowers: number;
  platformsCount: number;
  /** First step of `missingItems`, if any. */
  nextStep: { label: string; section: string } | null;
}

/** One calendar month (Asia/Kolkata), oldest first. */
export interface EarningsMonth {
  /** `YYYY-MM`. */
  month: string;
  paidPaise: number;
  pendingPaise: number;
}

/** Daily profile views for the last 30 days, oldest first. */
export type ViewsSeries = number[];

export const PendingActionKind = {
  INVITE: "INVITE",
  REVISION_REQUESTED: "REVISION_REQUESTED",
  DELIVERY_DUE_SOON: "DELIVERY_DUE_SOON",
  MISSING_PAYOUT: "MISSING_PAYOUT",
} as const;
export type PendingActionKind = (typeof PendingActionKind)[keyof typeof PendingActionKind];

export interface PendingAction {
  kind: PendingActionKind;
  jobTitle: string;
  dueAt: string | null;
  /** App-relative path the dashboard card links to. */
  link: string;
}

export interface CreatorDashboard extends CreatorDashboardCore {
  stats: DashboardStats;
  hero: DashboardHero;
  /** Last 6 months, oldest first. */
  earningsByMonth: EarningsMonth[];
  viewsSeries: ViewsSeries;
  /** Up to 5 open jobs matching the creator's city/category/type and rate. */
  jobsForYou: JobListItem[];
  pendingActions: PendingAction[];
  /** Up to 3. */
  recentMessages: ConversationListItem[];
  /** Up to 5. */
  recentNotifications: NotificationView[];
}
