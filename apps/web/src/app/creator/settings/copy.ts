import { NotificationType } from "@aurevia/shared";

/** User-facing strings for `/creator/settings`. */
export const settingsCopy = {
  title: "Settings",
  notifications: "Email notifications",
  notificationsHint: "In-app notifications are always on. Choose what you'd also like emailed.",
  payout: "Payout details",
  payoutHint: "Where we send your money once a business pays.",
  edit: "Edit",
  add: "Add",
  logOut: "Log out",
  logOutHint: "You'll need to verify your phone number again to sign back in.",
  saved: "Preferences saved.",
  saveFailed: "Couldn't save. Please try again.",
};

export const notificationTypeLabel: Record<string, string> = {
  [NotificationType.INVITE_RECEIVED]: "A business invites you to a job",
  [NotificationType.APPLICATION_SHORTLISTED]: "A business shortlists your application",
  [NotificationType.APPLICATION_REJECTED]: "A business declines your application",
  [NotificationType.HIRED]: "You're hired for a job",
  [NotificationType.PAYMENT_CONFIRMED]: "A business's payment is confirmed",
  [NotificationType.REVISION_REQUESTED]: "A business asks for a revision",
  [NotificationType.WORK_APPROVED]: "Your delivered work is approved",
  [NotificationType.PAYOUT_SENT]: "You're paid out",
  [NotificationType.VERIFICATION_APPROVED]: "Your verification is approved",
  [NotificationType.VERIFICATION_REJECTED]: "Your verification is rejected",
};
