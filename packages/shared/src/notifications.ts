import { z } from "zod";

import { cursorQuerySchema, enumValues } from "./schemas";

export const NotificationType = {
  INVITE_RECEIVED: "INVITE_RECEIVED",
  APPLICATION_SHORTLISTED: "APPLICATION_SHORTLISTED",
  APPLICATION_REJECTED: "APPLICATION_REJECTED",
  HIRED: "HIRED",
  PAYMENT_CONFIRMED: "PAYMENT_CONFIRMED",
  REVISION_REQUESTED: "REVISION_REQUESTED",
  WORK_APPROVED: "WORK_APPROVED",
  PAYOUT_SENT: "PAYOUT_SENT",
  VERIFICATION_APPROVED: "VERIFICATION_APPROVED",
  VERIFICATION_REJECTED: "VERIFICATION_REJECTED",
  NEW_MESSAGE: "NEW_MESSAGE",
} as const;
export type NotificationType = (typeof NotificationType)[keyof typeof NotificationType];

/** NEW_MESSAGE is in-app only by design — chat already has its own unread indicator, and an
 *  email per message would be noise. Every other type may be emailed, subject to preference. */
export const EMAILABLE_NOTIFICATION_TYPES = Object.values(NotificationType).filter(
  (t) => t !== NotificationType.NEW_MESSAGE,
);

export const notificationListQuerySchema = cursorQuerySchema.extend({
  unread: z.coerce.boolean().optional(),
});
export type NotificationListQuery = z.infer<typeof notificationListQuerySchema>;

export const notificationPreferencesSchema = z.object({
  /** Notification types this user does NOT want emailed. In-app delivery is never optional. */
  emailOff: z.array(z.enum(enumValues(NotificationType))).max(EMAILABLE_NOTIFICATION_TYPES.length),
});
export type NotificationPreferencesInput = z.infer<typeof notificationPreferencesSchema>;

// ---------------------------------------------------------------------------------------------
// View / response types
// ---------------------------------------------------------------------------------------------

export interface NotificationView {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  link: string | null;
  readAt: string | null;
  createdAt: string;
}

export interface UnreadCountResponse {
  count: number;
}

export interface NotificationPreferencesView {
  emailOff: NotificationType[];
}
