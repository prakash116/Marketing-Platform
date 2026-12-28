/** User-facing strings for `/admin/**`. */
export const adminHomeCopy = {
  title: "Admin",
  paymentsCard: "Payments awaiting verification",
  payoutsCard: "Payouts due to creators",
  disputesCard: "Open disputes to resolve",
};

export const adminPaymentsCopy = {
  title: "Payments to verify",
  empty: "No payments waiting on you.",
  utrLabel: (utr: string) => `UTR: ${utr}`,
  hasScreenshot: "· has screenshot",
  verify: "Verify",
  reject: "Reject",
  cancel: "Cancel",
  verifySuccess: "Payment verified — the contract is now active.",
  verifyError: "Could not verify that payment.",
  rejectTitle: "Reject this payment",
  rejectReasonLabel: "Reason (shown to the business)",
  rejectConfirm: "Reject payment",
  rejectSuccess: "Payment rejected.",
  rejectError: "Could not reject that payment.",
  screenshot: "View screenshot",
};

export const adminPayoutsDueCopy = {
  title: "Payouts due",
  empty: "No payouts waiting on you.",
  gross: "Gross",
  commission: "Commission",
  tds: "TDS",
  net: "Net payout",
  markPaid: "Mark paid",
  markPaidTitle: "Record the payout",
  utrLabel: "Payout UTR / transaction reference",
  confirm: "Confirm paid",
  success: "Payout recorded — the creator has been notified.",
  error: "Could not record that payout.",
};

export const adminDisputesCopy = {
  title: "Open disputes",
  subtitle:
    "Each contract here is on hold. Read the reason and evidence, check the chat and the delivery, then decide. Both sides see your note.",
  empty: "No open disputes.",
  raisedBy: { BUSINESS: "Raised by the business", CREATOR: "Raised by the creator" },
  raisedOn: (d: string) => `on ${d}`,
  parties: (creator: string, business: string) => `${creator} for ${business}`,
  agreed: "Agreed",
  paid: "Business paid",
  notPaid: "No verified payment",
  statusBefore: (label: string) => `Was: ${label}`,
  deliveries: (n: number) => (n === 1 ? "1 delivery" : `${n} deliveries`),
  evidence: "Evidence",
  evidenceAlt: (n: number) => `Evidence image ${n}`,
  openContract: "Open contract",
  openChat: "Open chat",
  decide: "Decide",
  decideTitle: (title: string) => `Resolve the dispute on "${title}"`,
  outcomeLabel: "Outcome",
  outcomes: {
    RESUME: {
      label: "Resume the work",
      hint: "The contract goes back to in progress. Use this when both sides have agreed a way forward.",
    },
    RELEASE: {
      label: "Approve and pay the creator",
      hint: "The delivery is approved and the contract joins the payouts-due queue.",
    },
    REFUND: {
      label: "Refund the business",
      hint: (amount: string) =>
        `${amount} goes back to the UPI account that paid. Make the transfer first, then record its UTR here.`,
    },
  },
  noteLabel: "Your decision, in writing (shown to both sides)",
  notePlaceholder: "What you looked at and why you decided this way.",
  noteShort: "Write at least 10 characters.",
  refundUtrLabel: "Refund UTR / transaction reference",
  refundUtrInvalid: "6 to 30 letters or digits.",
  confirm: "Resolve dispute",
  cancel: "Cancel",
  success: "Dispute resolved — both sides have been notified.",
  error: "Could not resolve that dispute.",
};
