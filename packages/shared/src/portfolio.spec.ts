import {
  DEFAULT_PORTFOLIO_SECTIONS,
  PORTFOLIO_SCORE_WEIGHTS,
  computePortfolioScore,
  experienceSchema,
  normalizeSections,
  updatePortfolioSettingsSchema,
  reorderSchema,
  trainingSchema,
  updateWorkItemSchema,
  workItemSchema,
} from "./portfolio";

const base = {
  title: "Campaign face",
  organisation: "Chai Point",
  type: "BRAND_COLLAB",
  startDate: "2024-03-01",
};

describe("experienceSchema", () => {
  it("needs either an end date or isCurrent, never both", () => {
    expect(experienceSchema.safeParse(base).success).toBe(false);
    expect(experienceSchema.safeParse({ ...base, isCurrent: true }).success).toBe(true);
    expect(experienceSchema.safeParse({ ...base, endDate: "2024-09-30" }).success).toBe(true);
    expect(
      experienceSchema.safeParse({ ...base, isCurrent: true, endDate: "2024-09-30" }).success,
    ).toBe(false);
  });

  it("rejects an end before the start, a future start and an over-long description", () => {
    expect(experienceSchema.safeParse({ ...base, endDate: "2024-01-01" }).success).toBe(false);
    expect(
      experienceSchema.safeParse({ ...base, startDate: "2999-01-01", isCurrent: true }).success,
    ).toBe(false);
    expect(
      experienceSchema.safeParse({ ...base, isCurrent: true, description: "x".repeat(501) })
        .success,
    ).toBe(false);
  });
});

describe("reorderSchema", () => {
  it("wants unique, non-empty ids", () => {
    expect(reorderSchema.safeParse({ ids: [] }).success).toBe(false);
    expect(reorderSchema.safeParse({ ids: ["a", "a"] }).success).toBe(false);
    expect(reorderSchema.safeParse({ ids: ["a", "b"] }).success).toBe(true);
  });
});

describe("trainingSchema", () => {
  const ok = { name: "Content strategy", institute: "IIM Indore", year: 2023 };
  it("bounds the year and wants an http(s) credential link", () => {
    expect(trainingSchema.safeParse(ok).success).toBe(true);
    expect(trainingSchema.safeParse({ ...ok, year: 1979 }).success).toBe(false);
    expect(trainingSchema.safeParse({ ...ok, year: new Date().getFullYear() + 1 }).success).toBe(
      false,
    );
    expect(trainingSchema.safeParse({ ...ok, credentialUrl: "ftp://x" }).success).toBe(false);
    expect(
      trainingSchema.safeParse({ ...ok, credentialUrl: "https://coursera.org/verify/1" }).success,
    ).toBe(true);
  });
});

describe("workItemSchema", () => {
  it("IMAGE needs a media id; link kinds need a platform link", () => {
    expect(workItemSchema.safeParse({ kind: "IMAGE", title: "Diwali shoot" }).success).toBe(false);
    expect(
      workItemSchema.safeParse({ kind: "IMAGE", mediaId: "m1", title: "Diwali shoot" }).success,
    ).toBe(true);
    expect(
      workItemSchema.safeParse({ kind: "REEL_LINK", url: "https://example.com/x", title: "Reel" })
        .success,
    ).toBe(false);
    const reel = workItemSchema.parse({
      kind: "REEL_LINK",
      url: "https://www.instagram.com/reel/abc/",
      title: "Reel",
      metrics: { views: 120000, likes: 4300 },
    });
    expect(reel.isFeatured).toBe(false);
  });

  it("CAMPAIGN is free-form, metrics are strict and dates cannot be in the future", () => {
    expect(workItemSchema.safeParse({ kind: "CAMPAIGN", title: "Summer launch" }).success).toBe(
      true,
    );
    expect(
      workItemSchema.safeParse({ kind: "CAMPAIGN", title: "x", metrics: { shares: 1 } }).success,
    ).toBe(false);
    expect(
      workItemSchema.safeParse({ kind: "CAMPAIGN", title: "x", publishedAt: "2999-01-01" }).success,
    ).toBe(false);
    expect(updateWorkItemSchema.safeParse({ kind: "IMAGE" }).success).toBe(true);
    expect(updateWorkItemSchema.parse({ kind: "IMAGE" })).toEqual({});
  });
});

describe("portfolio settings", () => {
  it("normalizeSections keeps the saved order, adds missing sections and locks rates visible", () => {
    const saved = [
      { key: "work", visible: true },
      { key: "rates", visible: false },
      { key: "work", visible: false },
      { key: "bogus", visible: true },
    ];
    const out = normalizeSections(saved);
    expect(out.map((s) => s.key)).toEqual([
      "about",
      "social",
      "work",
      "experience",
      "training",
      "rates",
      "reviews",
      "connections",
    ]);
    expect(normalizeSections([{ key: "reviews", visible: false }])[0]).toEqual({
      key: "reviews",
      visible: false,
    });
    expect(normalizeSections(saved).find((s) => s.key === "rates")?.visible).toBe(true);
    expect(normalizeSections(null)).toEqual(DEFAULT_PORTFOLIO_SECTIONS);
  });

  it("rejects duplicate sections and unknown accents", () => {
    expect(
      updatePortfolioSettingsSchema.safeParse({
        sections: [
          { key: "about", visible: true },
          { key: "about", visible: false },
        ],
      }).success,
    ).toBe(false);
    expect(updatePortfolioSettingsSchema.safeParse({ themeAccent: "#ff0000" }).success).toBe(false);
    expect(updatePortfolioSettingsSchema.safeParse({ themeAccent: "accent" }).success).toBe(true);
  });
});

describe("computePortfolioScore", () => {
  const empty = {
    hasAvatar: false,
    hasCover: false,
    headline: null,
    bio: null,
    niche: 0,
    platforms: 0,
    workItems: 0,
    experiences: 0,
    trainings: 0,
    rates: 0,
  };

  it("weights add up to 100 and an empty portfolio scores 0 with every section missing", () => {
    expect(Object.values(PORTFOLIO_SCORE_WEIGHTS).reduce((a, b) => a + b, 0)).toBe(100);
    const score = computePortfolioScore(empty);
    expect(score.percent).toBe(0);
    expect(score.missing.map((m) => m.key)).toEqual([
      "hero",
      "work",
      "about",
      "social",
      "rates",
      "experience",
      "training",
    ]);
  });

  it("hero needs avatar + cover + headline; work needs three items", () => {
    expect(
      computePortfolioScore({ ...empty, hasAvatar: true, hasCover: true, headline: " " }).percent,
    ).toBe(0);
    expect(
      computePortfolioScore({ ...empty, hasAvatar: true, hasCover: true, headline: "Food creator" })
        .percent,
    ).toBe(20);
    expect(computePortfolioScore({ ...empty, workItems: 2 }).percent).toBe(0);
    expect(computePortfolioScore({ ...empty, workItems: 3 }).percent).toBe(20);
  });

  it("a full portfolio scores 100", () => {
    const full = computePortfolioScore({
      hasAvatar: true,
      hasCover: true,
      headline: "Comedy creator",
      bio: "Hi",
      niche: 2,
      platforms: 1,
      workItems: 3,
      experiences: 1,
      trainings: 1,
      rates: 1,
    });
    expect(full).toEqual({ percent: 100, missing: [] });
  });
});
