import {
  BUSINESS_SLUG_REGEX,
  billingAddressSchema,
  computeBusinessCompletion,
  businessSlugSchema,
  businessSocialsSchema,
  patchBusinessProfileSchema,
  slugifyBusinessName,
  updateBusinessBillingSchema,
} from "./business";

describe("businessSlugSchema", () => {
  it("accepts and lowercases a valid slug", () => {
    expect(businessSlugSchema.parse("Spice-Route-21")).toBe("spice-route-21");
  });

  it.each(["ab", "-leading", "trailing-", "dou--ble", "has space", "x".repeat(41)])(
    "rejects %s",
    (bad: string) => {
      expect(businessSlugSchema.safeParse(bad).success).toBe(false);
    },
  );

  it("regex matches what slugify produces", () => {
    for (const name of ["Spice Route Kitchen", "Glow & Co.", "ACME—Agency 42", "  A B C  "]) {
      expect(slugifyBusinessName(name)).toMatch(BUSINESS_SLUG_REGEX);
    }
  });
});

describe("slugifyBusinessName", () => {
  it("builds a hyphenated lowercase slug", () => {
    expect(slugifyBusinessName("Spice Route Kitchen")).toBe("spice-route-kitchen");
  });

  it("collapses punctuation and trims hyphens", () => {
    expect(slugifyBusinessName("Glow & Co.!!")).toBe("glow-co");
  });

  it("pads very short results to the minimum length", () => {
    expect(slugifyBusinessName("A").length).toBeGreaterThanOrEqual(3);
  });
});

describe("businessSocialsSchema", () => {
  it("strips unknown keys", () => {
    const parsed = businessSocialsSchema.parse({
      instagram: "spiceroute",
      tiktok: "nope",
    });
    expect(parsed).toEqual({ instagram: "spiceroute" });
  });
});

describe("billingAddressSchema", () => {
  it("accepts a full address", () => {
    expect(
      billingAddressSchema.safeParse({
        line1: "12 MG Road",
        city: "Bengaluru",
        state: "Karnataka",
        pincode: "560001",
      }).success,
    ).toBe(true);
  });

  it.each(["05600", "0560011", "012345"])("rejects pincode %s", (pincode: string) => {
    expect(
      billingAddressSchema.safeParse({
        line1: "x",
        city: "y",
        state: "z",
        pincode,
      }).success,
    ).toBe(false);
  });
});

describe("updateBusinessBillingSchema", () => {
  const base = {
    legalName: "Spice Route Hospitality Pvt Ltd",
    billingAddress: {
      line1: "12 MG Road",
      city: "Bengaluru",
      state: "Karnataka",
      pincode: "560001",
    },
    invoiceEmail: "Billing@Example.com",
  };

  it("lowercases the invoice email and uppercases the GSTIN", () => {
    const parsed = updateBusinessBillingSchema.parse({ ...base, gstin: "29abcde1234f1z5" });
    expect(parsed.invoiceEmail).toBe("billing@example.com");
    expect(parsed.gstin).toBe("29ABCDE1234F1Z5");
  });

  it("rejects a malformed GSTIN", () => {
    expect(updateBusinessBillingSchema.safeParse({ ...base, gstin: "NOT-A-GSTIN" }).success).toBe(
      false,
    );
  });
});

describe("patchBusinessProfileSchema", () => {
  it("accepts a partial patch and strips unknown fields", () => {
    const parsed = patchBusinessProfileSchema.parse({
      tagline: "Food that travels",
      hacker: true,
    });
    expect(parsed).toEqual({ tagline: "Food that travels" });
  });

  it("bounds foundedYear", () => {
    expect(patchBusinessProfileSchema.safeParse({ foundedYear: 1899 }).success).toBe(false);
    expect(
      patchBusinessProfileSchema.safeParse({ foundedYear: new Date().getFullYear() + 1 }).success,
    ).toBe(false);
  });

  it("rejects a non-http website", () => {
    expect(patchBusinessProfileSchema.safeParse({ website: "ftp://x.dev" }).success).toBe(false);
  });
});

describe("computeBusinessCompletion", () => {
  const empty = {
    businessName: null,
    categoryId: null,
    cityId: null,
    logoMediaId: null,
    coverMediaId: null,
    about: null,
    socials: null,
    legalName: null,
    billingAddress: null,
    invoiceEmail: null,
    verificationStatus: "NONE",
  };

  it("is 0 for an empty profile and 100 for a full one", () => {
    expect(computeBusinessCompletion(empty)).toBe(0);
    expect(
      computeBusinessCompletion({
        businessName: "Spice Route",
        categoryId: "c1",
        cityId: "c2",
        logoMediaId: "m1",
        coverMediaId: "m2",
        about: "We make food content.",
        socials: { instagram: "spiceroute" },
        legalName: "Spice Route Pvt Ltd",
        billingAddress: { line1: "x" },
        invoiceEmail: "b@x.in",
        verificationStatus: "VERIFIED",
      }),
    ).toBe(100);
  });

  it("needs both logo and cover for the branding slice", () => {
    expect(computeBusinessCompletion({ ...empty, logoMediaId: "m1" })).toBe(0);
    expect(computeBusinessCompletion({ ...empty, logoMediaId: "m1", coverMediaId: "m2" })).toBe(15);
  });

  it("counts billing only when complete", () => {
    expect(computeBusinessCompletion({ ...empty, legalName: "L", invoiceEmail: "a@b.c" })).toBe(0);
    expect(
      computeBusinessCompletion({
        ...empty,
        legalName: "L",
        invoiceEmail: "a@b.c",
        billingAddress: { line1: "x" },
      }),
    ).toBe(20);
  });
});
