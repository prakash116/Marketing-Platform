import { describe, expect, it } from "vitest";

import { fadeUp, hoverLift, panelIn, scaleInUp, stagger } from "./motion";

describe("motion presets", () => {
  it("every entry preset moves only opacity and transform", () => {
    for (const preset of [fadeUp, scaleInUp, panelIn]) {
      const hidden = preset.hidden as Record<string, unknown>;
      const show = preset.show as Record<string, unknown>;
      expect(hidden.opacity).toBe(0);
      expect(show.opacity).toBe(1);
      expect(Object.keys(hidden).every((k) => ["opacity", "y", "scale"].includes(k))).toBe(true);
    }
  });

  it("stagger builds a parent that delays its children", () => {
    const show = stagger(0.06, 0.2).show as { transition: Record<string, number> };
    expect(show.transition).toEqual({ staggerChildren: 0.06, delayChildren: 0.2 });
    const base = stagger().show as { transition: Record<string, number> };
    expect(base.transition.staggerChildren).toBe(0.07);
  });

  it("hover lift only translates", () => {
    expect(hoverLift.y).toBe(-4);
  });
});
