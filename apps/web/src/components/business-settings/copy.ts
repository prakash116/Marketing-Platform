import { NotificationType } from "@aurevia/shared";

/** User-facing strings for `/business/settings` and `/business/restore`. */
export const businessSettingsCopy = {
  title: "Settings",
  subtitle: "Your account, notifications and sign-in.",

  account: {
    title: "Account",
    nameLabel: "Your name",
    nameHint: "Shown to creators in messages. Your business name is set in your business profile.",
    save: "Save",
    nameSaved: "Name saved.",
    nameFailed: "Couldn't save your name. Try again.",
    phoneLabel: "Mobile number",
    phoneHint: "You sign in with this number, so it can't be changed here.",
    emailLabel: "Email",
    emailNone: "No email added",
    emailHint: "We email you the updates you choose below.",
    addEmail: "Add email",
    changeEmail: "Change",
  },

  email: {
    titleAdd: "Add your email",
    titleChange: "Change your email",
    emailLabel: "Email address",
    emailPlaceholder: "you@business.com",
    sendCode: "Send code",
    invalidEmail: "Enter a valid email address.",
    codeTitle: "Enter the 6-digit code",
    codeSent: (email: string) => `We sent a code to ${email}. It expires in 10 minutes.`,
    codeLabel: "6-digit code",
    verify: "Verify email",
    resend: "Resend code",
    resendIn: (seconds: number) =>
      `Resend in ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`,
    useAnother: "Use a different email",
    saved: "Email verified and saved.",
    attemptsLeft: (n: number) => `Incorrect code. ${n} ${n === 1 ? "try" : "tries"} left.`,
    errors: {
      EMAIL_TAKEN: "That email is already used by another Aurevia account.",
      EMAIL_UNCHANGED: "That's already your email.",
      EMAIL_CODE_INVALID: "Incorrect code. Check the email and try again.",
      EMAIL_CODE_EXPIRED: "This code has expired. Send a new one.",
      EMAIL_CODE_RATE_LIMITED: "Too many codes requested. Wait a bit and try again.",
    } as Partial<Record<string, string>>,
    errorFallback: "Something went wrong. Please try again.",
  },

  profileLink: {
    title: "Business profile and billing",
    body: "Name, logo, about, location, and the GST details printed on your invoices.",
    action: "Edit business profile",
  },

  notifications: {
    title: "Email notifications",
    hint: "In-app notifications are always on. Choose what you'd also like emailed.",
    noEmail: "Add an email above to receive these.",
    saved: "Preferences saved.",
    saveFailed: "Couldn't save. Please try again.",
  },

  sessions: {
    title: "Sign-in",
    logOut: "Log out",
    logOutHint: "Sign out on this device.",
    logOutAll: "Log out of all devices",
    logOutAllHint: "Signs you out everywhere, including phones and browsers you've lost.",
    confirmTitle: "Log out of all devices?",
    confirmBody:
      "You'll be signed out on every device, including this one. You'll need your phone number and a code to sign back in.",
    confirm: "Log out everywhere",
    cancel: "Cancel",
    failed: "Couldn't log out of other devices. Try again.",
  },

  danger: {
    title: "Delete business account",
    body: (days: number) =>
      `Your public profile and jobs are hidden right away. You can restore everything for ${days} days; after that the profile is removed for good.`,
    action: "Delete business account",
    blockedTitle: "Finish your active work first",
    blockedBody: "You can delete your business once nothing is in progress:",
    blockers: {
      jobsWithHires: (n: number) => `${n} open ${n === 1 ? "job has" : "jobs have"} hired creators`,
      activeContracts: (n: number) => `${n} active ${n === 1 ? "contract" : "contracts"}`,
      pendingPayments: (n: number) =>
        `${n} ${n === 1 ? "payment is" : "payments are"} waiting for verification`,
    },
    viewJobs: "View jobs",
    viewContracts: "View contracts",
    viewPayments: "View payments",
    dialogTitle: "Delete your business account?",
    whatHappens: "What happens",
    consequences: [
      "Your public business page disappears and you stop appearing in search.",
      "Open and draft jobs are closed, and pending offers are withdrawn.",
      "Invoices, payments and finished contracts are kept, as the law requires.",
    ],
    restoreNote: (days: number) =>
      `You can restore your business from this account for ${days} days.`,
    reasonLabel: "Why are you leaving? (optional)",
    reasonPlaceholder: "It helps us improve Aurevia.",
    confirmLabel: (word: string) => `Type ${word} to confirm`,
    confirmWord: "DELETE",
    confirm: "Delete business",
    cancel: "Keep my business",
    failed: "Couldn't delete your business. Try again.",
    blocked: "Something is still in progress. Check the list and try again.",
    loadFailed: "Couldn't check whether your business can be deleted.",
    retry: "Try again",
  },
};

export const restoreCopy = {
  title: "Your business account is deleted",
  deletedOn: (date: string) => `Deleted on ${date}.`,
  restoreUntil: (date: string, days: number) =>
    `You can restore it until ${date} (${days} ${days === 1 ? "day" : "days"} left). After that, your business profile is removed for good.`,
  whatComesBack:
    "Restoring brings back your profile, public page and history. Jobs that were closed when you deleted stay closed; you can post them again.",
  kept: "Invoices and contract records are kept either way.",
  restore: "Restore my business",
  restored: "Welcome back! Your business is restored.",
  restoreFailed: "Couldn't restore your business. Try again.",
  goneTitle: "This business can no longer be restored",
  goneBody:
    "The 30-day restore window has passed, so the profile has been removed. Invoices and contract records are kept.",
  switchToCreator: "Go to my creator account",
  logOut: "Log out",
  loadFailed: "Couldn't load your account status.",
  retry: "Try again",
};

/** Emails a business can turn off (in-app delivery is always on). */
export const businessNotificationLabels: [NotificationType, string][] = [
  [NotificationType.NEW_APPLICATION, "A creator applies to your job"],
  [NotificationType.INVITE_ACCEPTED, "A creator accepts your invite"],
  [NotificationType.INVITE_DECLINED, "A creator declines your invite"],
  [NotificationType.OFFER_ACCEPTED, "A creator accepts your offer"],
  [NotificationType.OFFER_DECLINED, "A creator declines your offer"],
  [NotificationType.WORK_UPDATE, "A creator posts a work update"],
  [NotificationType.DELIVERY_SUBMITTED, "A creator submits their work"],
  [NotificationType.CONTRACT_AUTO_APPROVED, "Delivered work is approved automatically"],
  [NotificationType.PAYMENT_VERIFIED, "Your payment is verified"],
  [NotificationType.PAYMENT_REJECTED, "Your payment couldn't be verified"],
  [NotificationType.DISPUTE_UPDATE, "A dispute is updated"],
  [NotificationType.BUSINESS_VERIFICATION_RESULT, "Your business verification is reviewed"],
  [NotificationType.CONNECTION_REQUEST, "Someone wants to connect"],
  [NotificationType.CONNECTION_ACCEPTED, "Someone accepts your connection request"],
];
