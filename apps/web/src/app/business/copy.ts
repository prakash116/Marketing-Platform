/** User-facing strings for the business side (`/business/**`). */
export const businessJobsListCopy = {
  title: "Your jobs",
  postJob: "Post a job",
  empty: "You haven't posted any jobs yet.",
  applicants: (n: number) => `${n} applicant${n === 1 ? "" : "s"}`,
};

export const jobFormCopy = {
  title: "Post a new job",
  titleLabel: "Job title",
  titlePlaceholder: "e.g. Instagram reel for our new menu launch",
  descriptionLabel: "Description",
  descriptionPlaceholder: "What should the creator do? Be specific.",
  deliverablesLabel: "Deliverables",
  budgetMinLabel: "Budget min (₹)",
  budgetMaxLabel: "Budget max (₹)",
  creatorsNeededLabel: "Creators needed",
  applyByLabel: "Apply by",
  deliverByLabel: "Deliver by",
  cityLabel: "City (optional — leave blank for remote)",
  anyCity: "Remote / any city",
  submit: "Post job",
  success: "Job posted!",
  error: "Could not post that job.",
};

export const jobDetailCopy = {
  applicants: "Applicants",
  noApplicants: "No applicants yet.",
  shortlist: "Shortlist",
  reject: "Reject",
  hire: "Hire",
  actionSuccess: "Done.",
  actionError: "Could not do that.",
  contracts: "Contracts",
  noContracts: "No contracts yet — hire an applicant to create one.",
  close: "Close job",
  closeConfirm: "Stop accepting new applications for this job?",
  closeSuccess: "Job closed.",
  closeError: "Could not close that job.",
};

export const paymentCopy = {
  title: "Pay for this contract",
  amount: "Agreed amount",
  platformFee: "Platform fee",
  gst: "GST",
  total: "Total to pay",
  payWith: "Open in your UPI app",
  utrLabel: "UTR / transaction reference",
  screenshotLabel: "Payment screenshot (optional)",
  uploading: "Uploading…",
  submit: "I've paid — submit for verification",
  success: "Payment submitted. An admin will verify it shortly.",
  error: "Could not submit that payment.",
};

export const contractDetailCopy = {
  status: "Status",
  deliveryHistory: "Delivery history",
};

export const reviewCopy = {
  latestDelivery: "Latest delivery",
  approve: "Approve",
  requestRevision: "Request revision",
  feedbackLabel: "What needs to change?",
  feedbackPlaceholder: "Be specific so the creator can fix it in one pass…",
  approveSuccess: "Approved! The payout will be processed.",
  revisionSuccess: "Revision requested.",
  reviewError: "Could not submit that review.",
};

export const businessSettingsCopy = {
  title: "Business settings",
  nameLabel: "Business name",
  categoryLabel: "Category",
  categoryPlaceholder: "e.g. Restaurant, Salon, Retail",
  cityLabel: "City",
  anyCity: "No city set",
  gstinLabel: "GSTIN (optional)",
  save: "Save",
  success: "Saved.",
  error: "Could not save your business details.",
};

export const businessDashboardCopy = {
  greeting: (name: string | null) => (name ? `Welcome back, ${name}` : "Welcome back"),
  agency: "Agency",
  business: "Business",
  verified: "Verified",
  verificationPending: "Verification pending",
  viewPublicProfile: "View public profile",
  completion: (percent: number) => `Profile ${percent}% complete`,
  completeProfile: "Complete profile",

  statOpenJobs: "Open jobs",
  statApplications: "Applications to review",
  statActiveContracts: "Active contracts",
  statCreatorsHired: "Creators hired",
  statSpendThisMonth: "Spend this month",
  statPendingPayments: "Payments due",
  vsPrevious: "vs prior 30 days",
  postedIn30d: (n: number) => `${n} posted in 30 days`,
  receivedIn30d: (n: number) => `${n} received in 30 days`,
  startedIn30d: (n: number) => `${n} started in 30 days`,
  connections: (n: number) => `${n} connection${n === 1 ? "" : "s"}`,
  lifetime: (amount: string) => `${amount} lifetime`,
  paymentsDue: (n: number) => (n === 0 ? "All paid up" : "Proof needed to start work"),

  spendTitle: "Spend",
  spendSubtitle: "Verified payments per month, incl. GST",
  spendEmpty: "No payments yet. Your spend shows here once a payment is verified.",
  seePayments: "Payments & invoices",

  pendingTitle: "Needs your attention",
  pendingEmpty: "Nothing pending. You're all caught up.",

  firstJobTitle: "Post your first job",
  firstJobBody:
    "Describe what you need and get applications from creators who match your city and category.",
  firstJobCta: "Post a job",

  recommendedTitle: "Creators for you",
  recommendedSubtitle: "Matched on your city and category",
  browseAll: "Browse all",
  findInCity: (city: string | null) => (city ? `Find creators in ${city}` : "Find creators"),
  recommendedEmpty: "No matches yet. Browse every creator instead.",
  scrollPrev: "Previous creators",
  scrollNext: "Next creators",

  messagesTitle: "Recent messages",
  messagesEmpty: "No conversations yet. Message a creator from their profile or an application.",
  notificationsTitle: "Notifications",
  notificationsEmpty: "You're all caught up.",
  viewAll: "View all",
};

export const businessPendingActionLabel: Record<string, string> = {
  APPLICATIONS_TO_REVIEW: "Review new applications",
  PAYMENT_TO_SUBMIT: "Submit payment",
  PAYMENT_REJECTED: "Payment rejected, resubmit",
  DELIVERY_TO_REVIEW: "Review delivery",
  OFFER_AWAITING_REPLY: "Offer awaiting reply",
  CONNECTION_REQUEST: "Connection request",
};
