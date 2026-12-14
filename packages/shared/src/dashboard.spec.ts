import { trendPercent } from "./dashboard";

describe("trendPercent", () => {
  it("is the rounded change against the previous period", () => {
    expect(trendPercent({ current: 15, previous: 10 })).toBe(50);
    expect(trendPercent({ current: 5, previous: 10 })).toBe(-50);
    expect(trendPercent({ current: 10, previous: 3 })).toBe(233);
  });

  it("is null with no previous base", () => {
    expect(trendPercent({ current: 4, previous: 0 })).toBeNull();
    expect(trendPercent({ current: 0, previous: 0 })).toBeNull();
  });
});
