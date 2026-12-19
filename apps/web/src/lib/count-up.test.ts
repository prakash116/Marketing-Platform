import { describe, expect, it } from "vitest";

import { countUpValue, easeOutExpo } from "./count-up";

describe("count-up", () => {
  it("eases from 0 to 1 and clamps", () => {
    expect(easeOutExpo(0)).toBe(0);
    expect(easeOutExpo(1)).toBe(1);
    expect(easeOutExpo(0.5)).toBeGreaterThan(0.9);
  });

  it("lands exactly on the target and never overshoots", () => {
    expect(countUpValue(1234, 0, 1200)).toBe(0);
    expect(countUpValue(1234, 600, 1200)).toBeGreaterThan(1100);
    expect(countUpValue(1234, 600, 1200)).toBeLessThan(1234);
    expect(countUpValue(1234, 1200, 1200)).toBe(1234);
    expect(countUpValue(1234, 5000, 1200)).toBe(1234);
    expect(countUpValue(1234, 100, 0)).toBe(1234);
  });
});
