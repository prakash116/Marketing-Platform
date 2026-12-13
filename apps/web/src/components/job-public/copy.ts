/** User-facing strings for the public job page (`/jobs/[id]-[slug]`). */
export const jobPageCopy = {
  notFoundTitle: "Job not found",
  metaDescription: (business: string, budget: string, place: string) =>
    `${business} is hiring a creator on Aurevia · ${budget} · ${place}`,
  breadcrumbJobs: "Jobs",
  breadcrumbLabel: "Breadcrumb",

  budget: "Budget",
  budgetRange: (min: string, max: string) => (min === max ? min : `${min} – ${max}`),
  location: "Location",
  remote: "Remote · work from anywhere",
  applyBy: "Apply by",
  deliverBy: "Deliver by",
  creatorsLabel: "Creators",
  creatorsNeeded: (n: number) => `${n} creator${n === 1 ? "" : "s"} needed`,
  posted: (ago: string) => `Posted ${ago}`,

  sections: {
    deliverables: "Deliverables",
    creatorTypes: "Looking for",
    categories: "Categories",
    brief: "The brief",
    references: "Reference files",
    similar: "Similar jobs",
  },
  anyCreator: "Any creator",
  referenceAlt: (n: number) => `Reference file ${n}`,
  openReference: (n: number) => `Open reference file ${n} in a new tab`,
  seeAllJobs: "See all jobs",

  business: {
    title: "About the business",
    verified: "Verified business",
    rating: (avg: string, count: number) => `${avg} · ${count} review${count === 1 ? "" : "s"}`,
    view: "View business profile",
  },

  actions: {
    apply: "Apply now",
    loginToApply: "Log in to apply",
    applied: "Applied",
    appliedHint: "You applied to this job. Track it in My jobs.",
    myApplications: "My applications",
    manage: "Manage job",
    ownerHint: "This is your job. Creators see this page.",
    cannotApply: "Finish your creator profile to apply.",
    finishProfile: "Finish profile",
    save: "Save job",
    saved: "Saved",
    saveFailed: "Couldn't update your saved jobs. Please try again.",
    share: "Share",
    shareText: (title: string) => `Paid creator job on Aurevia: ${title}`,
    closes: (label: string) => label,
  },

  apply: {
    title: "Apply to this job",
    jobLabel: (title: string, business: string) => `${title} · ${business}`,
    messageLabel: "Message to the business",
    messageRequired: "Write a short message to the business.",
    messagePlaceholder:
      "Say hello, share a similar piece of work and how you'd approach this brief…",
    quoteLabel: "Your quote (₹)",
    quoteRange: (min: string, max: string) => `Enter an amount between ${min} and ${max}.`,
    quoteFromRates: "Pre-filled from your rate card.",
    quoteFromBudget: "Pre-filled with the top of their budget. Set your own price.",
    outsideBudget: (range: string) => `Their budget is ${range}. You can still quote outside it.`,
    submit: "Send application",
    cancel: "Cancel",
    success: "Application sent! The business will see it right away.",
    failed: "Couldn't send your application. Please try again.",
  },
};
