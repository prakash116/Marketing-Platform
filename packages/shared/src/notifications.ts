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
  NEW_APPLICATION: "NEW_APPLICATION",
  INVITE_ACCEPTED: "INVITE_ACCEPTED",
  INVITE_DECLINED: "INVITE_DECLINED",
  OFFER_RECEIVED: "OFFER_RECEIVED",
  OFFER_ACCEPTED: "OFFER_ACCEPTED",
  OFFER_DECLINED: "OFFER_DECLINED",
  WORK_UPDATE: "WORK_UPDATE",
  DELIVERY_SUBMITTED: "DELIVERY_SUBMITTED",
  PAYMENT_VERIFIED: "PAYMENT_VERIFIED",
  PAYMENT_REJECTED: "PAYMENT_REJECTED",
  CONTRACT_AUTO_APPROVED: "CONTRACT_AUTO_APPROVED",
  DISPUTE_UPDATE: "DISPUTE_UPDATE",
  BUSINESS_VERIFICATION_RESULT: "BUSINESS_VERIFICATION_RESULT",
  CONNECTION_REQUEST: "CONNECTION_REQUEST",
  CONNECTION_ACCEPTED: "CONNECTION_ACCEPTED",
  JOB_MATCH: "JOB_MATCH",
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
