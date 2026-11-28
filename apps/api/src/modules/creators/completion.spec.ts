import { type CompletionInput, computeCompletion, isPublishable } from "./completion";

const empty: CompletionInput = {
  displayName: null,
  username: null,
  cityId: null,
  bio: null,
  avatarMediaId: null,
  platforms: 0,
  types: 0,
  categories: 0,
  rates: 0,
  samples: 0,
  hasPayout: false,
  verified: false,
};

const full: CompletionInput = {
  displayName: "Riya",
  username: "riya",
  cityId: "c1",
  bio: "Food blogger from Delhi",
  avatarMediaId: "m1",
  platforms: 2,
  types: 1,
  categories: 2,
  rates: 3,
  samples: 3,
  hasPayout: true,
  verified: true,
};

describe("computeCompletion", () => {
  it("is 0% with every item missing, in display order", () => {
    const r = computeCompletion(empty);
    expect(r.percent).toBe(0);
    expect(r.missingItems.map((m) => m.key)).toEqual([
      "displayName",
      "username",
      "city",
      "bio",
      "avatar",
      "platform",
      "types",
      "categories",
      "rates",
      "samples",
      "payout",
      "verified",
    ]);
    expect(r.missingItems[5]).toMatchObject({ section: "platforms", weight: 20 });
  });

  it("is 100% when everything is done", () => {
    expect(computeCompletion(full)).toEqual({ percent: 100, missingItems: [] });
  });

  it("gives partial basic-info credit and needs 3 samples", () => {
    const r = computeCompletion({ ...empty, displayName: "Riya", username: "riya", samples: 2 });
    expect(r.percent).toBe(8);
    expect(r.missingItems.map((m) => m.key)).toContain("samples");
    expect(computeCompletion({ ...full, verified: false, hasPayout: false }).percent).toBe(85);
  });

  it("treats whitespace-only text as missing", () => {
    expect(computeCompletion({ ...full, bio: "   " }).missingItems.map((m) => m.key)).toEqual([
      "bio",
    ]);
  });
});

describe("isPublishable", () => {
  it("needs basic info + 1 platform + 1 rate (not samples/payout/verification)", () => {
    const minimal = {
      ...full,
      types: 0,
      categories: 0,
      samples: 0,
      hasPayout: false,
      verified: false,
    };
    expect(isPublishable(minimal)).toBe(true);
    expect(isPublishable({ ...minimal, rates: 0 })).toBe(false);
    expect(isPublishable({ ...minimal, platforms: 0 })).toBe(false);
    expect(isPublishable({ ...minimal, avatarMediaId: null })).toBe(false);
  });
});
