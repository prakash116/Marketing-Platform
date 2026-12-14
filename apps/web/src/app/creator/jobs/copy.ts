/** User-facing strings for `/creator/jobs`, `/creator/jobs/applications`, `/creator/jobs/invites`,
 *  `/creator/jobs/saved` and `/creator/jobs/[id]`. */
export const jobsPageCopy = {
  title: "Find jobs",
  tabBrowse: "Browse",
  tabSaved: "Saved",
  tabApplications: "My applications",
  tabInvites: "Invites",
  tabOffers: "Offers",
  tabOffersPending: (n: number) => `Offers, ${n} waiting for your answer`,
};

export const savedJobsCopy = {
  save: (title: string) => `Save “${title}”`,
  unsave: (title: string) => `Remove “${title}” from saved jobs`,
  saveFailed: "Couldn't update your saved jobs. Try again.",
  emptyTitle: "No saved jobs yet",
  emptyBody: "Tap the bookmark on any job to keep it here for later.",
  browse: "Browse jobs",
  closed: "No longer open",
  savedAgo: (ago: string) => `Saved ${ago}`,
  loadMore: "Load more",
  error: "Couldn't load your saved jobs.",
  retry: "Try again",
};

export const applicationsCopy = {
  title: "My applications",
  empty: "You haven't applied to any jobs yet.",
  withdraw: "Withdraw",
  withdrawn: "Withdrawn",
  withdrawConfirm: "Withdraw this application?",
  withdrawSuccess: "Application withdrawn.",
  withdrawError: "Could not withdraw that application.",
};

export const invitesCopy = {
  title: "Invites",
  empty: "No invites yet — businesses can invite you to apply directly.",
  accept: "Accept",
  decline: "Decline",
  acceptSuccess: "Invite accepted — you're now shortlisted.",
  acceptError: "Could not accept that invite.",
  declineSuccess: "Invite declined.",
  declineError: "Could not decline that invite.",
};

export const jobDetailCopy = {
  budget: "Budget",
  deliverBy: "Deliver by",
  applyBy: "Apply by",
  creatorsNeeded: (n: number) => `${n} creator${n === 1 ? "" : "s"} needed`,
  aboutThisJob: "About this job",
  applyTitle: "Apply to this job",
  messageLabel: "Message to the business",
  messagePlaceholder: "Tell them why you're a good fit…",
  quoteLabel: "Your quote (₹)",
  submit: "Submit application",
  applySuccess: "Application sent!",
  applyError: "Could not submit your application.",
  alreadyApplied: "You already applied to this job.",
  applicationStatus: (status: string) => `Your application: ${status}`,
  closedForApplications: "This job is no longer accepting applications.",
};
