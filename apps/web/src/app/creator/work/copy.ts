/** User-facing strings for `/creator/work` and `/creator/work/[id]`. */
export const workListCopy = {
  title: "My work",
  empty: "No contracts yet — once a business hires you, it shows up here.",
  deliverBy: "Deliver by",
};

export const workDetailCopy = {
  viewBusiness: (name: string) => `View ${name}'s public profile`,
  messageBusiness: (name: string) => `Message ${name}`,
  reviewTitle: "Review",
  reviewDone: "The work is approved. Tell other creators what working with this business was like.",
  yourReview: "Your review",
  theirReview: "Their review of you",
  agreed: "Agreed amount",
  revisions: "Revisions",
  deliverBy: "Deliver by",
  timeline: "Status",
  deliveries: "Delivery history",
  noDeliveries: "Nothing submitted yet.",
  submitTitle: "Submit your work",
  resubmitTitle: "Resubmit your work",
  linksLabel: "Links to your content",
  linksPlaceholder: "https://instagram.com/reel/…",
  linksHint: "One link per line.",
  noteLabel: "Note (optional)",
  notePlaceholder: "Anything the business should know…",
  submit: "Submit delivery",
  submitSuccess: "Delivery submitted!",
  submitError: "Could not submit your delivery.",
  revisionsUsed: (used: number, max: number) => `${used} of ${max} revisions used`,
  revisionLimitReached:
    "The revision limit has been reached — this delivery will be the final one.",
  needAtLeastOneLink: "Add at least one link",
};

/** Dispute card on `/creator/work/[id]`: the reason as raised and, once decided, the outcome. */
export const workDisputeCopy = {
  title: "Dispute",
  open: "This contract is on hold while the Aurevia team looks into it. Keep the chat open; you will be told the outcome here.",
  raisedBy: { BUSINESS: "Raised by the business", CREATOR: "Raised by you" },
  on: (d: string) => `on ${d}`,
  outcome: "Outcome",
  decided: (d: string) => `Decided by Aurevia on ${d}`,
  resolution: {
    RESUME: "Work continues",
    RELEASE: "Work approved, payout on its way",
    REFUND: "Contract closed, business refunded",
  },
};
