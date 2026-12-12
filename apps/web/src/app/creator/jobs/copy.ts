/** User-facing strings for `/creator/jobs`, `/creator/jobs/applications`, `/creator/jobs/invites`
 *  and `/creator/jobs/[id]`. */
export const jobsPageCopy = {
  title: "Find jobs",
  searchPlaceholder: "Search jobs…",
  anyCity: "Any city",
  anyCategory: "Any category",
  sortNewest: "Newest",
  sortBudget: "Highest budget",
  tabBrowse: "Browse",
  tabApplications: "My applications",
  tabInvites: "Invites",
  tabOffers: "Offers",
  tabOffersPending: (n: number) => `Offers, ${n} waiting for your answer`,
  empty: "No jobs match your filters right now.",
  loadMore: "Load more",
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
