/** User-facing strings for the business side (`/business/**`). */
export const businessHomeCopy = {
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
