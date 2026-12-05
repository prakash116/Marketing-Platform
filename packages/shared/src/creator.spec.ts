import {
  CREATOR_LIMITS,
  updatePortfolioProfileSchema,
  createPlatformSchema,
  createSampleSchema,
  detectPlatform,
  formatFollowers,
  payoutSchema,
  ratesSchema,
  usernameSchema,
  COMPLETION_ITEMS,
} from "./creator";

describe("formatFollowers", () => {
  it.each([
    [0, "0"],
    [950, "950"],
    [1000, "1K"],
    [12_400, "12.4K"],
    [999_950, "1M"],
    [1_200_000, "1.2M"],
    [2_500_000_000, "2.5B"],
  ])("%d → %s", (n, s) => expect(formatFollowers(n)).toBe(s));
});

describe("detectPlatform", () => {
  it.each([
    ["https://www.instagram.com/reel/abc", "INSTAGRAM"],
    ["https://youtu.be/xyz", "YOUTUBE"],
    ["https://m.youtube.com/shorts/1", "YOUTUBE"],
    ["https://x.com/someone", "X"],
    ["https://twitter.com/someone", "X"],
    ["https://share.myjosh.in/video/1", "JOSH"],
    ["https://example.com/post", null],
    ["https://instagram.com.evil.com/x", null],
    ["not a url", null],
  ])("%s → %s", (url, platform) => expect(detectPlatform(url)).toBe(platform));
});

describe("usernameSchema", () => {
  it("lowercases and accepts valid usernames", () => {
    expect(usernameSchema.parse("  Riya.Sharma_ ".trim().replace(/_$/, ""))).toBe("riya.sharma");
    expect(usernameSchema.parse("chef_99")).toBe("chef_99");
  });

  it.each(["ab", "a".repeat(31), ".riya", "riya.", "ri..ya", "ri._ya", "riya sharma", "riyä"])(
    "rejects %s",
    (u) => expect(usernameSchema.safeParse(u).success).toBe(false),
  );

  it("rejects reserved words", () => {
    const r = usernameSchema.safeParse("Admin");
    expect(r.success).toBe(false);
    expect(r.error?.issues[0]?.message).toMatch(/reserved/);
  });
});

describe("createPlatformSchema", () => {
  const base = { platform: "INSTAGRAM", handle: "@riya", followers: 12000 } as const;
  it("strips @ and checks the URL matches the platform", () => {
    const ok = createPlatformSchema.parse({ ...base, url: "https://instagram.com/riya" });
    expect(ok.handle).toBe("riya");
    expect(
      createPlatformSchema.safeParse({ ...base, url: "https://youtube.com/@riya" }).success,
    ).toBe(false);
    expect(
      createPlatformSchema.safeParse({ ...base, platform: "OTHER", url: "https://riya.blog" })
        .success,
    ).toBe(true);
  });
});

describe("ratesSchema", () => {
  it("requires a label for CUSTOM and forbids duplicate deliverables", () => {
    expect(
      ratesSchema.safeParse({ rates: [{ deliverable: "CUSTOM", pricePaise: 50000 }] }).success,
    ).toBe(false);
    expect(
      ratesSchema.safeParse({
        rates: [
          { deliverable: "INSTA_REEL", pricePaise: 50000 },
          { deliverable: "INSTA_REEL", pricePaise: 60000 },
        ],
      }).success,
    ).toBe(false);
    expect(
      ratesSchema.safeParse({
        rates: [
          { deliverable: "CUSTOM", customLabel: "Podcast guest", pricePaise: 50000 },
          { deliverable: "CUSTOM", customLabel: "Live session", pricePaise: 60000 },
        ],
      }).success,
    ).toBe(true);
  });

  it("rejects fractional paise and prices under ₹1", () => {
    expect(
      ratesSchema.safeParse({ rates: [{ deliverable: "INSTA_REEL", pricePaise: 100.5 }] }).success,
    ).toBe(false);
    expect(
      ratesSchema.safeParse({ rates: [{ deliverable: "INSTA_REEL", pricePaise: 99 }] }).success,
    ).toBe(false);
  });
});

describe("payoutSchema", () => {
  it("normalises PAN/GSTIN to upper case and validates formats", () => {
    const ok = payoutSchema.parse({
      upiId: "riya@okhdfc",
      pan: "abcde1234f",
      legalName: "Riya Sharma",
      gstin: "07abcde1234f1z5",
    });
    expect(ok).toMatchObject({ pan: "ABCDE1234F", gstin: "07ABCDE1234F1Z5" });
    expect(payoutSchema.safeParse({ ...ok, upiId: "riya" }).success).toBe(false);
    expect(payoutSchema.safeParse({ ...ok, pan: "ABCD1234F" }).success).toBe(false);
    expect(payoutSchema.safeParse({ ...ok, gstin: "123" }).success).toBe(false);
  });
});

describe("createSampleSchema", () => {
  it("accepts known platform links and rejects others", () => {
    expect(
      createSampleSchema.safeParse({ kind: "LINK", url: "https://www.instagram.com/reel/abc" })
        .success,
    ).toBe(true);
    expect(createSampleSchema.safeParse({ kind: "LINK", url: "https://example.com" }).success).toBe(
      false,
    );
  });
});

it("completion weights add up to 100", () => {
  expect(COMPLETION_ITEMS.reduce((sum, i) => sum + i.weight, 0)).toBe(100);
});

describe("updatePortfolioProfileSchema", () => {
  it("caps the headline at 80 characters and the bio at 1000", () => {
    expect(updatePortfolioProfileSchema.safeParse({ headline: "x".repeat(80) }).success).toBe(true);
    expect(updatePortfolioProfileSchema.safeParse({ headline: "x".repeat(81) }).success).toBe(
      false,
    );
    expect(CREATOR_LIMITS.bioMax).toBe(1000);
  });

  it("needs a date when busy, dedupes work modes and bounds the audience", () => {
    expect(
      updatePortfolioProfileSchema.safeParse({ availability: "BUSY", availableFrom: null }).success,
    ).toBe(false);
    expect(
      updatePortfolioProfileSchema.safeParse({ availability: "BUSY", availableFrom: "2027-01-10" })
        .success,
    ).toBe(true);
    const modes = updatePortfolioProfileSchema.parse({ workModes: ["REMOTE", "REMOTE", "TRAVEL"] });
    expect(modes.workModes).toEqual(["REMOTE", "TRAVEL"]);
    expect(
      updatePortfolioProfileSchema.safeParse({
        audience: { topCities: ["Delhi"], genderSplit: { female: 70, male: 40 } },
      }).success,
    ).toBe(false);
    expect(
      updatePortfolioProfileSchema.safeParse({
        audience: {
          topCities: ["Delhi", "Jaipur"],
          ageRange: "18–24",
          genderSplit: { female: 60 },
        },
      }).success,
    ).toBe(true);
    expect(
      updatePortfolioProfileSchema.safeParse({ audience: { topCities: Array(6).fill("x") } })
        .success,
    ).toBe(false);
  });
});
