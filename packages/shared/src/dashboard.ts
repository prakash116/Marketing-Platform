import type { ConversationListItem } from "./chat";
import type { CreatorDashboardCore } from "./creator";
import type { CreatorSearchCard } from "./creator-search";
import type { PublicJobCard } from "./jobs";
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

// ---------------------------------------------------------------------------------------------
// T11 (business side): business dashboard
// ---------------------------------------------------------------------------------------------

export interface BusinessDashboardStats {
  openJobs: number;
  activeContracts: number;
  /** Distinct creators with at least one contract. */
  creatorsHired: number;
  spendThisMonthPaise: number;
  lifetimeSpendPaise: number;
  /** Contracts awaiting a payment (to submit or resubmit). */
  pendingPayments: number;
  applicationsToReview: number;
  connections: number;
  unreadMessages: number;
  unreadNotifications: number;
}

/** A count over the last 30 days next to the 30 days before it. */
export interface BusinessTrend {
  current: number;
  previous: number;
}

/** 30-day trends behind the dashboard's stat tiles. */
export interface BusinessDashboardTrends {
  jobsPosted: BusinessTrend;
  applicationsReceived: BusinessTrend;
  contractsStarted: BusinessTrend;
  /** Verified payments, in paise. */
  spendPaise: BusinessTrend;
}

/** Percent change from `previous` to `current`; null when there is no previous base. */
export function trendPercent(trend: BusinessTrend): number | null {
  if (trend.previous === 0) return null;
  return Math.round(((trend.current - trend.previous) / trend.previous) * 100);
}

/** One calendar month (Asia/Kolkata), oldest first. */
export interface SpendMonth {
  /** `YYYY-MM`. */
  month: string;
  spendPaise: number;
}

export const BusinessPendingActionKind = {
  APPLICATIONS_TO_REVIEW: "APPLICATIONS_TO_REVIEW",
  PAYMENT_TO_SUBMIT: "PAYMENT_TO_SUBMIT",
  PAYMENT_REJECTED: "PAYMENT_REJECTED",
  DELIVERY_TO_REVIEW: "DELIVERY_TO_REVIEW",
  OFFER_AWAITING_REPLY: "OFFER_AWAITING_REPLY",
  CONNECTION_REQUEST: "CONNECTION_REQUEST",
} as const;
export type BusinessPendingActionKind =
  (typeof BusinessPendingActionKind)[keyof typeof BusinessPendingActionKind];

export interface BusinessPendingAction {
  kind: BusinessPendingActionKind;
  /** Job/offer title or counterpart name the card shows. */
  title: string;
  dueAt: string | null;
  /** App-relative path the dashboard card links to. */
  link: string;
}

export interface BusinessDashboard {
  businessName: string | null;
  slug: string | null;
  accountType: string;
  completionPercent: number;
  verificationStatus: string;
  status: string;
  stats: BusinessDashboardStats;
  trends: BusinessDashboardTrends;
  /** Last 12 months, oldest first. */
  spendByMonth: SpendMonth[];
  pendingActions: BusinessPendingAction[];
  /** Up to 3. */
  recentMessages: ConversationListItem[];
  /** Up to 5. */
  recentNotifications: NotificationView[];
  /** Up to 6, matched on the business's city and category. */
  recommendedCreators: CreatorSearchCard[];
}

export interface CreatorDashboard extends CreatorDashboardCore {
  stats: DashboardStats;
  hero: DashboardHero;
  /** Last 6 months, oldest first. */
  earningsByMonth: EarningsMonth[];
  viewsSeries: ViewsSeries;
  /** Up to 5 open jobs matching the creator's city/category/type and rate. */
  jobsForYou: PublicJobCard[];
  pendingActions: PendingAction[];
  /** Up to 3. */
  recentMessages: ConversationListItem[];
  /** Up to 5. */
  recentNotifications: NotificationView[];
}
