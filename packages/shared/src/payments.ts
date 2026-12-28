import { z } from "zod";

import { type ContractStatus } from "./jobs";
import { cuidSchema, cursorQuerySchema, enumValues } from "./schemas";

export const PaymentStatus = {
  SUBMITTED: "SUBMITTED",
  VERIFIED: "VERIFIED",
  REJECTED: "REJECTED",
  /** A verified payment that was returned to the business after a dispute. */
  REFUNDED: "REFUNDED",
} as const;
export type PaymentStatus = (typeof PaymentStatus)[keyof typeof PaymentStatus];

export const PayoutStatus = { PENDING: "PENDING", PAID: "PAID" } as const;
export type PayoutStatus = (typeof PayoutStatus)[keyof typeof PayoutStatus];

const UTR_REGEX = /^[A-Za-z0-9]{6,30}$/;

export const submitPaymentSchema = z.object({
  utr: z.string().trim().regex(UTR_REGEX, "must be a valid UTR / transaction reference"),
  screenshotMediaId: cuidSchema.optional(),
});
export type SubmitPaymentInput = z.infer<typeof submitPaymentSchema>;

export const rejectPaymentSchema = z.object({
  reason: z.string().trim().min(1).max(500),
});
export type RejectPaymentInput = z.infer<typeof rejectPaymentSchema>;

export const recordPayoutSchema = z.object({
  utr: z.string().trim().regex(UTR_REGEX, "must be a valid UTR / transaction reference"),
});
export type RecordPayoutInput = z.infer<typeof recordPayoutSchema>;

export const earningsLedgerQuerySchema = cursorQuerySchema;
export type EarningsLedgerQuery = z.infer<typeof earningsLedgerQuerySchema>;

export const payoutListQuerySchema = cursorQuerySchema.extend({
  status: z.enum(enumValues(PayoutStatus)).optional(),
});
export type PayoutListQuery = z.infer<typeof payoutListQuerySchema>;

// ---------------------------------------------------------------------------------------------
// Money math
//
// Every function here is pure (no DB, no Date.now()) so it can be unit-tested directly against
// fixed inputs. `rates` always comes from the `Setting` table at runtime — nothing here hardcodes
// a percentage, only the formula. All amounts are integer paise; `percentOf` rounds to the
// nearest paisa rather than truncating, so rounding error cannot systematically favour one side.
// ---------------------------------------------------------------------------------------------

export interface PaymentRates {
  /** GST on the platform's own fee — the taxable service Aurevia supplies, not the
   *  creator's content, which is between the business and the creator. */
  gstPercent: number;
  /** Aurevia's fee, charged to the business on top of the agreed contract amount. */
  platformFeePercent: number;
  /** Aurevia's commission, deducted from the creator's payout. */
  creatorCommissionPercent: number;
  /** TDS withheld from the creator's payout per Section 194J-style professional fees. */
  tdsPercent: number;
}

/**
 * Four separate `Setting` rows (not one combined row) — `prisma/seed.ts`'s `SETTINGS` constant
 * already seeds exactly these keys, and keeping them separate lets an admin change one rate
 * (say, a GST change) with a single-row update rather than a read-modify-write of a JSON blob.
 */
export const PAYMENT_RATE_SETTING_KEYS = {
  gstPercent: "gst_percent",
  platformFeePercent: "business_commission_percent",
  creatorCommissionPercent: "creator_commission_percent",
  tdsPercent: "tds_percent",
} satisfies Record<keyof PaymentRates, string>;

export const INVOICE_PREFIX_SETTING_KEY = "invoice_prefix";

/** Used only if a Setting row is ever missing — the seed always creates it, so this is a
 *  last-resort fallback, not the source of truth. */
export const DEFAULT_PAYMENT_RATES: PaymentRates = {
  gstPercent: 18,
  platformFeePercent: 10,
  creatorCommissionPercent: 10,
  tdsPercent: 1,
};

function percentOf(amountPaise: number, percent: number): number {
  return Math.round((amountPaise * percent) / 100);
}

export interface PaymentBreakdown {
  amountPaise: number;
  platformFeePaise: number;
  gstPaise: number;
  totalPaise: number;
}

/** What the business owes to start a contract. */
export function computePaymentBreakdown(
  agreedPaise: number,
  rates: PaymentRates,
): PaymentBreakdown {
  const platformFeePaise = percentOf(agreedPaise, rates.platformFeePercent);
  const gstPaise = percentOf(platformFeePaise, rates.gstPercent);
  return {
    amountPaise: agreedPaise,
    platformFeePaise,
    gstPaise,
    totalPaise: agreedPaise + platformFeePaise + gstPaise,
  };
}

export interface PayoutBreakdown {
  grossPaise: number;
  commissionPaise: number;
  tdsPaise: number;
  netPaise: number;
}

/** What the creator actually receives once the business's payment is approved. */
export function computePayoutBreakdown(agreedPaise: number, rates: PaymentRates): PayoutBreakdown {
  const commissionPaise = percentOf(agreedPaise, rates.creatorCommissionPercent);
  const tdsPaise = percentOf(agreedPaise, rates.tdsPercent);
  return {
    grossPaise: agreedPaise,
    commissionPaise,
    tdsPaise,
    netPaise: agreedPaise - commissionPaise - tdsPaise,
  };
}

// ---------------------------------------------------------------------------------------------
// View / response types
// ---------------------------------------------------------------------------------------------

export interface PaymentView {
  id: string;
  contractId: string;
  amountPaise: number;
  gstPaise: number;
  platformFeePaise: number;
  totalPaise: number;
  utr: string;
  screenshotMediaId: string | null;
  status: PaymentStatus;
  createdAt: string;
}

export interface PayoutTransactionView {
  id: string;
  contractId: string;
  jobTitle: string;
  grossPaise: number;
  commissionPaise: number;
  tdsPaise: number;
  netPaise: number;
  utr: string | null;
  status: PayoutStatus;
  paidAt: string | null;
  createdAt: string;
}

/** Row in the admin's "payouts due" list — an APPROVED contract waiting to be paid out. */
export interface PayoutDueItem {
  contractId: string;
  jobTitle: string;
  creatorName: string | null;
  businessName: string | null;
  breakdown: PayoutBreakdown;
}

export interface EarningsSummary {
  lifetimeNetPaise: number;
  pendingPaise: number;
  paidThisMonthPaise: number;
}

export interface EarningsLedgerEntry {
  contractId: string;
  jobTitle: string;
  grossPaise: number;
  commissionPaise: number;
  tdsPaise: number;
  netPaise: number;
  contractStatus: string;
  payoutStatus: PayoutStatus | null;
  createdAt: string;
}

export interface InvoiceView {
  id: string;
  number: string;
  contractId: string;
  lines: unknown;
  totals: unknown;
  pdfUrl: string | null;
  createdAt: string;
}

/**
 * Structured data for a payout slip. The frontend renders this as a printable page (browser
 * print-to-PDF) rather than the API generating a binary PDF — a deliberate scope cut from the
 * spec's BullMQ + headless-renderer + S3 pipeline, recorded in docs/creator-dashboard-audit.md.
 */
export interface PayoutSlipView {
  payoutId: string;
  jobTitle: string;
  businessName: string | null;
  grossPaise: number;
  commissionPaise: number;
  tdsPaise: number;
  netPaise: number;
  utr: string | null;
  paidAt: string | null;
  createdAt: string;
}

/** Builds a `upi://pay` deep link any UPI app can open directly, amount in rupees (not paise). */
export function buildUpiLink(input: {
  payeeVpa: string;
  payeeName: string;
  amountPaise: number;
  note: string;
}): string {
  const params = new URLSearchParams({
    pa: input.payeeVpa,
    pn: input.payeeName,
    am: (input.amountPaise / 100).toFixed(2),
    cu: "INR",
    tn: input.note,
  });
  return `upi://pay?${params.toString()}`;
}

/** What a business sees on the "pay for this contract" page. */
/** One UTR submission for a contract (a rejected one can be followed by a fresh attempt). */
export interface PaymentAttemptView {
  id: string;
  utr: string;
  status: PaymentStatus;
  rejectionReason: string | null;
  createdAt: string;
}

export interface PaymentPageView {
  contractId: string;
  /** Job or offer title. */
  jobTitle: string;
  creatorName: string;
  contractStatus: ContractStatus;
  /** Most recent UTR submission, if any: drives the status banner and resubmit flow. */
  latestPayment: PaymentAttemptView | null;
  /** GST invoice, once the payment is verified. */
  invoice: { id: string; number: string } | null;
  breakdown: PaymentBreakdown;
  companyUpiId: string;
  companyUpiName: string;
  /** `upi://pay?...` deep link a UPI app can open directly. */
  upiLink: string;
  /** Same string, for rendering as a QR code. */
  qrData: string;
  /** CGST/SGST vs IGST, from the business state vs the platform state. */
  gstSplit: GstSplit;
}

// ---------------------------------------------------------------------------------------------
// T9: GST split + business payment/invoice lists
// ---------------------------------------------------------------------------------------------

export interface GstSplit {
  /** INTRA = same state (CGST + SGST), INTER = different or unknown state (IGST). */
  mode: "INTRA" | "INTER";
  cgstPaise: number;
  sgstPaise: number;
  igstPaise: number;
}

/**
 * Split the GST between CGST/SGST (same state as the platform) or IGST (everything else).
 * Paise stay exact: CGST takes the floor half, SGST the remainder.
 */
export function splitGst(
  gstPaise: number,
  buyerState: string | null | undefined,
  companyState: string,
): GstSplit {
  const intra =
    !!buyerState && buyerState.trim().toLowerCase() === companyState.trim().toLowerCase();
  if (!intra) return { mode: "INTER", cgstPaise: 0, sgstPaise: 0, igstPaise: gstPaise };
  const cgstPaise = Math.floor(gstPaise / 2);
  return { mode: "INTRA", cgstPaise, sgstPaise: gstPaise - cgstPaise, igstPaise: 0 };
}

export const businessPaymentListQuerySchema = cursorQuerySchema.extend({
  status: z.enum(enumValues(PaymentStatus)).optional(),
});
export type BusinessPaymentListQuery = z.infer<typeof businessPaymentListQuerySchema>;

export interface BusinessPaymentView {
  id: string;
  contractId: string;
  title: string;
  creatorName: string;
  totalPaise: number;
  utr: string;
  status: PaymentStatus;
  /** The GST invoice raised when this payment was verified. */
  invoiceId: string | null;
  rejectionReason: string | null;
  /** Set when the payment was returned after a dispute: the UTR of the transfer back. */
  refund: { utr: string; amountPaise: number; refundedAt: string } | null;
  /** True when this payment was rejected and the contract is back awaiting payment. */
  canResubmit: boolean;
  createdAt: string;
}

export const invoiceListQuerySchema = cursorQuerySchema;
export type InvoiceListQuery = z.infer<typeof invoiceListQuerySchema>;

export interface BusinessInvoiceView {
  id: string;
  number: string;
  contractId: string;
  title: string;
  creatorName: string;
  totalPaise: number;
  createdAt: string;
}

// ---------------------------------------------------------------------------------------------
// T12: spend report
// ---------------------------------------------------------------------------------------------

export const SPEND_GROUP_BYS = ["month", "creator", "job"] as const;
export type SpendGroupBy = (typeof SPEND_GROUP_BYS)[number];

export const spendReportQuerySchema = z
  .object({
    from: z.coerce.date().optional(),
    to: z.coerce.date().optional(),
    groupBy: z.enum(SPEND_GROUP_BYS).default("month"),
  })
  .strip()
  .refine((q) => !q.from || !q.to || q.from.getTime() <= q.to.getTime(), {
    message: "from must be before to",
    path: ["to"],
  });
export type SpendReportQuery = z.infer<typeof spendReportQuerySchema>;

export interface SpendReportRow {
  /** Month `YYYY-MM`, creator id or job/offer id, depending on groupBy. */
  key: string;
  /** Month, creator display name or job title. */
  label: string;
  payments: number;
  spendPaise: number;
}

export interface SpendReport {
  groupBy: SpendGroupBy;
  from: string | null;
  to: string | null;
  rows: SpendReportRow[];
  totalPaise: number;
}
