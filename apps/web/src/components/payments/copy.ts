import type { PaymentStatus, SpendGroupBy } from "@aurevia/shared";

export const paymentStatusLabel: Record<PaymentStatus, string> = {
  SUBMITTED: "Under review",
  VERIFIED: "Verified",
  REJECTED: "Rejected",
  REFUNDED: "Refunded",
};

/** /business/contracts/[id]/payment */
export const paymentPageCopy = {
  back: "Back to contract",
  title: "Pay for this contract",
  subtitle: (creator: string) => `Hiring ${creator}. Work starts once we confirm your payment.`,
  notFound: "We couldn't load this payment.",
  retry: "Try again",

  breakdownTitle: "What you pay",
  creatorFee: (creator: string) => `Creator fee (${creator})`,
  platformFee: "Aurevia platform fee",
  cgst: "CGST",
  sgst: "SGST",
  igst: "IGST",
  gstNote: "GST is charged on the platform fee only.",
  total: "Total to pay",

  stepPay: "1. Pay with UPI",
  stepPayHint: "Scan the code with any UPI app (GPay, PhonePe, Paytm, BHIM) or open your UPI app.",
  qrAlt: (amount: string) => `UPI QR code to pay ${amount} to Aurevia`,
  payWithApp: (amount: string) => `Pay ${amount} with UPI app`,
  payWithAppHint: "Opens your UPI app on this phone with the amount filled in.",
  upiId: "UPI ID",
  payee: "Paying to",
  copy: "Copy",
  copied: "UPI ID copied",
  copyFailed: "Couldn't copy. Select the UPI ID and copy it manually.",
  amountExact: (amount: string) => `Pay exactly ${amount} so we can match it to this contract.`,

  stepProof: "2. Tell us you've paid",
  stepProofHint:
    "Enter the UTR (12-digit reference) from your UPI app's payment details. A screenshot helps us verify faster.",
  utrLabel: "UTR / transaction reference",
  utrPlaceholder: "e.g. 412345678901",
  utrError: "Enter the 6–30 letter or number reference from your UPI app.",
  screenshotLabel: "Payment screenshot (optional)",
  screenshotHint: "PNG, JPG or WebP. Only Aurevia's payments team can see it.",
  addScreenshot: "Add screenshot",
  replaceScreenshot: "Replace",
  removeScreenshot: "Remove screenshot",
  screenshotAlt: "Your payment screenshot",
  uploading: "Uploading…",
  uploadFailed: "That screenshot couldn't be uploaded. Try again.",
  submit: "Submit for verification",
  submitted: "Payment submitted. We'll verify it shortly.",
  submitFailed: "Couldn't submit that payment. Try again.",
  utrUsed: "This UTR has already been used. Check the reference and try again.",

  statusTitle: "Payment status",
  underReview: "We're verifying your payment",
  underReviewBody: (utr: string, date: string) =>
    `UTR ${utr}, submitted ${date}. This usually takes a few hours on working days; you'll get a notification.`,
  rejected: "Your last payment couldn't be verified",
  rejectedBody: (utr: string) => `UTR ${utr} was not accepted.`,
  rejectedReason: "Reason",
  rejectedNext: "Check the reference and pay again or submit the correct UTR below.",
  verified: "Payment verified",
  verifiedBody: (utr: string) => `UTR ${utr}. Thank you, the creator has started work.`,
  invoice: (number: string) => `Download invoice ${number}`,
  invoiceFailed: "Couldn't open the invoice. Try again.",
  notPayable: "Nothing to pay for this contract.",
  viewContract: "View contract",
  allPayments: "All payments",
};

/** Compact "next step" card on the contract detail page. */
export const paymentNextStepCopy = {
  title: "Pay to start the work",
  body: (total: string) =>
    `Pay ${total} by UPI and share the UTR. The creator starts as soon as we confirm it.`,
  rejected: (reason: string | null) =>
    reason ? `Your last payment was rejected: ${reason}` : "Your last payment was rejected.",
  pay: (total: string) => `Pay ${total}`,
  breakdown: (fee: string, gst: string) => `Includes platform fee ${fee} + GST ${gst}`,
};

/** /business/payments */
export const billingCopy = {
  title: "Payments & invoices",
  subtitle: "Your UPI payments, GST invoices and spend in one place.",
  tabs: { payments: "Payments", invoices: "Invoices", spend: "Spend report" },
  error: "We couldn't load this. Try again.",
  retry: "Try again",
  loadMore: "Load more",

  statusFilter: "Filter payments by status",
  statusAll: "All",
  utr: (utr: string) => `UTR ${utr}`,
  paidOn: (date: string) => `Submitted ${date}`,
  resubmit: "Pay again",
  invoice: "Invoice",
  invoiceFor: (title: string) => `Download the invoice for ${title}`,
  openContract: (title: string) => `Open contract: ${title}`,
  refunded: (amount: string, date: string) =>
    `${amount} returned to the UPI account that paid, ${date}.`,
  refundRef: (utr: string) => `Refund reference ${utr}`,
  emptyPayments: "No payments yet. When you hire a creator, you pay here by UPI.",
  emptyPaymentsFiltered: "No payments with this status.",

  invoiceDate: (date: string) => `Issued ${date}`,
  download: "Download PDF",
  downloadLabel: (number: string) => `Download invoice ${number} as PDF`,
  emptyInvoices: "No invoices yet. We issue a GST invoice as soon as a payment is verified.",
  invoiceFailed: "Couldn't open the invoice. Try again.",

  from: "From",
  to: "To",
  groupBy: "Group by",
  groupByLabel: { month: "Month", creator: "Creator", job: "Job" } satisfies Record<
    SpendGroupBy,
    string
  >,
  rangeError: "The start date must be before the end date.",
  clearDates: "All time",
  exportCsv: "Export CSV",
  exportFailed: "Couldn't export the report. Try again.",
  totalSpend: "Total spend",
  paymentsCount: "Verified payments",
  biggest: (group: string) => `Top ${group.toLowerCase()}`,
  chartTitle: (group: string) => `Spend by ${group.toLowerCase()}`,
  tableCaption: (group: string) => `Spend by ${group.toLowerCase()}`,
  colPayments: "Payments",
  colSpend: "Spend",
  total: "Total",
  emptySpend: "No verified payments in this period.",
  spendNote: "Includes creator fees, platform fees and GST on verified payments.",
};
