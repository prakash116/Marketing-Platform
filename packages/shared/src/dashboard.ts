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
}

export const PendingActionKind = {
  INVITE: "INVITE",
  REVISION_REQUESTED: "REVISION_REQUESTED",
  DELIVERY_DUE_SOON: "DELIVERY_DUE_SOON",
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
  /** Up to 5 open jobs matching the creator's city/category/type and rate. */
  jobsForYou: JobListItem[];
  pendingActions: PendingAction[];
  /** Up to 3. */
  recentMessages: ConversationListItem[];
  /** Up to 5. */
  recentNotifications: NotificationView[];
}
