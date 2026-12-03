/** User-facing strings for `/admin/**`. */
export const adminHomeCopy = {
  title: "Admin",
  paymentsCard: "Payments awaiting verification",
  payoutsCard: "Payouts due to creators",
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
