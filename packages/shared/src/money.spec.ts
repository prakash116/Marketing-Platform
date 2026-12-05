import { formatINR, formatINRCompact, rupeesToPaise } from "./money";

describe("formatINR", () => {
  it("formats paise with Indian digit grouping", () => {
    expect(formatINR(12345678)).toBe("₹1,23,456.78");
  });

  it("handles zero, small and negative amounts", () => {
    expect(formatINR(0)).toBe("₹0.00");
    expect(formatINR(5)).toBe("₹0.05");
    expect(formatINR(-1999)).toBe("-₹19.99");
  });

  it("keeps bigint precision beyond Number.MAX_SAFE_INTEGER", () => {
    expect(formatINR(900719925474099123n)).toBe("₹9,00,71,99,25,47,40,991.23");
  });

  it("rejects floats", () => {
    expect(() => formatINR(10.5)).toThrow(RangeError);
  });

  it("converts rupees to paise", () => {
    expect(rupeesToPaise(199.99)).toBe(19999);
  });
});

describe("formatINRCompact", () => {
  it("drops .00 on whole rupees and keeps real paise", () => {
    expect(formatINRCompact(4_000_000)).toBe("₹40,000");
    expect(formatINRCompact(4_000_050)).toBe("₹40,000.50");
    expect(formatINRCompact(0)).toBe("₹0");
  });
});
