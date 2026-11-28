import { formatIndianMobile, fromE164, isValidIndianMobile, toE164, toMobileDigits } from "./phone";
import { indianPhoneSchema } from "./schemas";

describe("phone helpers", () => {
  it("keeps digits only and drops a pasted +91 or 0 prefix", () => {
    expect(toMobileDigits("98765 43210")).toBe("9876543210");
    expect(toMobileDigits("+91 98765-43210")).toBe("9876543210");
    expect(toMobileDigits("098765 43210")).toBe("9876543210");
    expect(toMobileDigits("98765432109999")).toBe("9876543210");
  });

  it("accepts 10-digit numbers starting with 6-9 only", () => {
    expect(isValidIndianMobile("9876543210")).toBe(true);
    expect(isValidIndianMobile("6000000000")).toBe(true);
    expect(isValidIndianMobile("5876543210")).toBe(false);
    expect(isValidIndianMobile("98765")).toBe(false);
  });

  it("formats as 98765 43210 while typing", () => {
    expect(formatIndianMobile("98765")).toBe("98765");
    expect(formatIndianMobile("987654")).toBe("98765 4");
    expect(formatIndianMobile("9876543210")).toBe("98765 43210");
  });

  it("round-trips between national digits and E.164", () => {
    expect(toE164("9876543210")).toBe("+919876543210");
    expect(fromE164("+919876543210")).toBe("9876543210");
    expect(fromE164("9876543210")).toBe("9876543210");
  });

  // The web app validates national digits; the API validates E.164. Both are
  // generated from INDIAN_MOBILE_NATIONAL, so they must agree on every number.
  it("agrees with indianPhoneSchema on what is valid", () => {
    for (const digits of ["9876543210", "6000000000", "5876543210", "98765", "1234567890"]) {
      expect(indianPhoneSchema.safeParse(toE164(digits)).success).toBe(isValidIndianMobile(digits));
    }
  });
});
