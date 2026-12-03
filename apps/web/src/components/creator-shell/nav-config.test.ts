import { describe, expect, it } from "vitest";

import { isNavActive } from "./nav-config";

describe("isNavActive", () => {
  it("matches Home only exactly", () => {
    expect(isNavActive("/creator", "/creator")).toBe(true);
    expect(isNavActive("/creator/work", "/creator")).toBe(false);
  });

  it("matches other items by prefix", () => {
    expect(isNavActive("/creator/work/abc", "/creator/work")).toBe(true);
    expect(isNavActive("/creator/work", "/creator/work")).toBe(true);
    expect(isNavActive("/creator/workshop", "/creator/work")).toBe(false);
  });
});
