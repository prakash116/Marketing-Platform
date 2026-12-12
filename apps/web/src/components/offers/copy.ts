import type { OfferFormError } from "@/lib/offer-form";

import type { OfferStatus, OfferTab } from "@aurevia/shared";

export const sendOfferCopy = {
  title: (name: string) => `Send ${name} an offer`,
  subtitle:
    "A direct offer skips the job post. If they accept, a contract is created and you pay through Aurevia before work starts.",
  titleLabel: "Offer title",
  titlePlaceholder: "e.g. Diwali store walkthrough reel",
  briefLabel: "Brief",
  briefPlaceholder: "What should the content show? Tone, must-mentions, where it will be posted…",
  deliverablesLabel: "Deliverables",
  amountLabel: "Amount (₹)",
  amountHint: "The full fee for everything above. GST is added on your invoice.",
  deliverByLabel: "Content due",
  messageLabel: "Message (optional)",
  messagePlaceholder: "A personal note. Why them?",
  expiryNote: (days: number) => `The offer expires if they do not answer within ${days} days.`,
  cancel: "Cancel",
  send: "Send offer",
  failed: "Could not send the offer. Please try again.",
  sentTitle: "Offer sent",
  sentBody: (name: string) =>
    `${name} has been notified. You can follow it, or withdraw it, from Offers.`,
  viewOffers: "View offers",
  done: "Done",
  errors: {
    titleShort: "Give the offer a title (at least 3 characters).",
    briefShort: "Describe the work in at least 10 characters.",
    deliverablesRequired: "Pick at least one deliverable.",
    amountRequired: "Enter the amount in whole rupees.",
    amountRange: "Enter an amount between ₹1 and ₹10,00,000.",
    dateRequired: "Pick a date.",
    datePast: "Pick a date after today.",
  } satisfies Record<OfferFormError, string>,
};

/** Hire dialog mode switch on the portfolio. */
export const hireModeCopy = {
  label: "How do you want to hire?",
  invite: "Invite to a job",
  offer: "Send an offer",
};

export const offersCopy = {
  businessTitle: "Offers",
  businessSubtitle: "Direct offers you have sent to creators.",
  creatorTitle: "Offers",
  findCreators: "Find creators",
  tabs: { pending: "Pending", accepted: "Accepted", closed: "Declined & expired" } satisfies Record<
    OfferTab,
    string
  >,
  /** Phones: the long "Declined & expired" would not fit beside the other two. */
  tabsShort: { pending: "Pending", accepted: "Accepted", closed: "Closed" } satisfies Record<
    OfferTab,
    string
  >,
  tabCount: (label: string, n: number | undefined) => (n === undefined ? label : `${label}, ${n}`),
  status: {
    PENDING: "Pending",
    ACCEPTED: "Accepted",
    DECLINED: "Declined",
    WITHDRAWN: "Withdrawn",
    EXPIRED: "Expired",
  } satisfies Record<OfferStatus, string>,
  to: (name: string) => `To ${name}`,
  from: (name: string) => `From ${name}`,
  amount: "Amount",
  deliverBy: "Content due",
  deliverables: "Deliverables",
  sent: (d: string) => `Sent ${d}`,
  expires: (d: string) => `Expires ${d}`,
  answered: (d: string) => `Answered ${d}`,
  withdrawnOn: (d: string) => `Withdrawn ${d}`,
  expiredOn: (d: string) => `Expired ${d}`,
  showBrief: "Show brief",
  hideBrief: "Hide brief",
  message: "Message",
  withdraw: "Withdraw",
  accept: "Accept",
  decline: "Decline",
  openContract: "Open contract",
  confirm: {
    withdrawTitle: "Withdraw this offer?",
    withdrawBody: (name: string) => `${name} can no longer accept it. They are not notified.`,
    acceptTitle: (title: string) => `Accept “${title}”?`,
    acceptBody: (amount: string) =>
      `This creates a contract for ${amount}. Work starts once the business has paid; you will be notified.`,
    declineTitle: (title: string) => `Decline “${title}”?`,
    declineBody: "The business is told you declined. This cannot be undone.",
    keep: "Keep it",
    cancel: "Cancel",
  },
  done: {
    withdraw: "Offer withdrawn",
    accept: "Offer accepted. A contract has been created.",
    decline: "Offer declined",
  },
  empty: {
    business: {
      pending:
        "No offers waiting for an answer. Send one from a creator's profile, search or a shortlist.",
      accepted: "Accepted offers will show here, each with its contract.",
      closed: "Declined, withdrawn and expired offers will show here.",
    } satisfies Record<OfferTab, string>,
    creator: {
      pending:
        "No offers right now. Businesses can send you an offer straight from your portfolio.",
      accepted: "Offers you accept will show here, each with its contract.",
      closed: "Declined, withdrawn and expired offers will show here.",
    } satisfies Record<OfferTab, string>,
  },
  error: "Could not load offers.",
  retry: "Try again",
  failed: "Something went wrong. Please try again.",
};
