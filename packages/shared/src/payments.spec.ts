import {
  splitGst,
  type PaymentRates,
  buildUpiLink,
  computePaymentBreakdown,
  computePayoutBreakdown,
} from "./payments";

const rates: PaymentRates = {
  gstPercent: 18,
  platformFeePercent: 10,
  creatorCommissionPercent: 15,
  tdsPercent: 10,
};

describe("computePaymentBreakdown", () => {
  it("computes platform fee and GST on the fee, not on the base amount", () => {
    // ₹10,000 agreed: fee = 10% of 1,000,000 = 100,000; GST = 18% of fee = 18,000.
    const result = computePaymentBreakdown(1_000_000, rates);
    expect(result).toEqual({
      amountPaise: 1_000_000,
      platformFeePaise: 100_000,
      gstPaise: 18_000,
      totalPaise: 1_118_000,
    });
  });

  it("is zero-fee-safe when platformFeePercent is 0", () => {
    const result = computePaymentBreakdown(1_000_000, { ...rates, platformFeePercent: 0 });
    expect(result.platformFeePaise).toBe(0);
    expect(result.gstPaise).toBe(0);
    expect(result.totalPaise).toBe(1_000_000);
  });

  it("rounds to the nearest paisa rather than truncating", () => {
    // 333 paise at 10% = 33.3 -> rounds to 33, not 33 by truncation coincidentally;
    // use a value where truncation and rounding actually differ: 335 * 10% = 33.5 -> 34.
    const result = computePaymentBreakdown(335, {
      ...rates,
      platformFeePercent: 10,
      gstPercent: 0,
    });
    expect(result.platformFeePaise).toBe(34);
  });

  it("never returns a negative or NaN amount for valid input", () => {
    const result = computePaymentBreakdown(0, rates);
    expect(result.totalPaise).toBe(0);
    expect(Number.isFinite(result.totalPaise)).toBe(true);
  });
});

describe("computePayoutBreakdown", () => {
  it("deducts commission and TDS from the gross, both computed off the gross", () => {
    // ₹10,000 gross: commission = 15% = 150,000; TDS = 10% = 100,000; net = 750,000.
    const result = computePayoutBreakdown(1_000_000, rates);
    expect(result).toEqual({
      grossPaise: 1_000_000,
      commissionPaise: 150_000,
      tdsPaise: 100_000,
      netPaise: 750_000,
    });
  });

  it("rounds each deduction independently", () => {
    // 101 paise at 15% = 15.15 -> 15; at 10% = 10.1 -> 10; net = 101 - 15 - 10 = 76.
    const result = computePayoutBreakdown(101, rates);
    expect(result.commissionPaise).toBe(15);
    expect(result.tdsPaise).toBe(10);
    expect(result.netPaise).toBe(76);
  });

  it("the net payout is never negative for sane rates (commission + TDS < 100%)", () => {
    const result = computePayoutBreakdown(1, rates);
    expect(result.netPaise).toBeGreaterThanOrEqual(0);
  });

  it("zero rates mean the creator keeps everything", () => {
    const result = computePayoutBreakdown(1_000_000, {
      ...rates,
      creatorCommissionPercent: 0,
      tdsPercent: 0,
    });
    expect(result.netPaise).toBe(1_000_000);
  });
});

describe("buildUpiLink", () => {
  it("builds a upi://pay link with the amount converted to rupees", () => {
    const link = buildUpiLink({
      payeeVpa: "aurevia@upi",
      payeeName: "Aurevia",
      amountPaise: 111800,
      note: "Contract c1",
    });
    expect(link).toBe("upi://pay?pa=aurevia%40upi&pn=Aurevia&am=1118.00&cu=INR&tn=Contract+c1");
  });

  it("always formats the amount with exactly 2 decimal places", () => {
    const link = buildUpiLink({ payeeVpa: "a@b", payeeName: "A", amountPaise: 100, note: "x" });
    expect(link).toContain("am=1.00");
  });
});

describe("splitGst", () => {
  it("splits intra-state GST into CGST + SGST with exact paise", () => {
    expect(splitGst(1801, "Karnataka", "Karnataka")).toEqual({
      mode: "INTRA",
      cgstPaise: 900,
      sgstPaise: 901,
      igstPaise: 0,
    });
  });

  it("is case/whitespace tolerant", () => {
    expect(splitGst(1000, " karnataka ", "Karnataka").mode).toBe("INTRA");
  });

  it("uses IGST for another or unknown state", () => {
    expect(splitGst(1000, "Maharashtra", "Karnataka")).toEqual({
      mode: "INTER",
      cgstPaise: 0,
      sgstPaise: 0,
      igstPaise: 1000,
    });
    expect(splitGst(1000, null, "Karnataka").mode).toBe("INTER");
  });
});
