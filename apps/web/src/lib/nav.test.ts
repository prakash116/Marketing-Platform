import { describe, expect, it } from "vitest";

import { badgeLabel, isNavActive } from "./nav";

describe("isNavActive", () => {
  it("matches section roots only exactly", () => {
    expect(isNavActive("/creator", "/creator")).toBe(true);
    expect(isNavActive("/creator/work", "/creator")).toBe(false);
    expect(isNavActive("/business", "/business")).toBe(true);
    expect(isNavActive("/business/jobs", "/business")).toBe(false);
  });

  it("matches other items by path prefix, not string prefix", () => {
    expect(isNavActive("/business/jobs/abc", "/business/jobs")).toBe(true);
    expect(isNavActive("/business/jobs", "/business/jobs")).toBe(true);
    expect(isNavActive("/business/jobsboard", "/business/jobs")).toBe(false);
  });
});

describe("badgeLabel", () => {
  it("hides zero and caps at 9+", () => {
    expect(badgeLabel(0)).toBeNull();
    expect(badgeLabel(undefined)).toBeNull();
    expect(badgeLabel(3)).toBe("3");
    expect(badgeLabel(12)).toBe("9+");
  });
});
