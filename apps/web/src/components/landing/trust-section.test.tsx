import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { landingCopy } from "@/app/(marketing)/copy";
import { MotionProvider } from "@/components/motion/motion-provider";

import { CountUp } from "./count-up";
import { statTiles, trustChips } from "./trust-helpers";

import type { LookupsResponse } from "@aurevia/shared";

describe("trust section helpers", () => {
  it("builds marquee chips from lookups and falls back to the static list", () => {
    expect(trustChips(null)).toEqual(landingCopy.trust.fallbackChips);
    const lookups = {
      cities: [{ name: "Delhi" }, { name: "Mumbai" }],
      categories: [{ name: "Food & Restaurants" }, { name: "Other" }],
    } as unknown as LookupsResponse;
    expect(trustChips(lookups)).toEqual(landingCopy.trust.fallbackChips);
    const big = {
      cities: Array.from({ length: 12 }, (_, i) => ({ name: `City ${i}` })),
      categories: [{ name: "Fashion" }, { name: "Other" }],
    } as unknown as LookupsResponse;
    expect(trustChips(big)).toHaveLength(11);
    expect(trustChips(big)).not.toContain("Other");
  });

  it("formats counts in en-IN and money from paise", () => {
    const tiles = statTiles({
      creators: 1234,
      businesses: 56,
      jobsPosted: 7890,
      paidOutPaise: 39_742_950,
      asOf: "2026-12-28T09:00:00.000Z",
    });
    expect(tiles.map((t) => [t.value, t.format])).toEqual([
      [1234, "count"],
      [56, "count"],
      [7890, "count"],
    ]);
    // Money is never shown on the landing page.
    expect(tiles.map((t) => t.key)).not.toContain("paidOut");
  });
});

describe("CountUp", () => {
  it("renders the final number in the server HTML and reserves its width", () => {
    render(
      <MotionProvider>
        <CountUp value={1234} format="count" />
      </MotionProvider>,
    );
    const el = screen.getByText("1,234");
    expect(el.style.minWidth).toBe("5ch");
    render(
      <MotionProvider>
        <CountUp value={39_742_950} format="inr" />
      </MotionProvider>,
    );
    expect(screen.getByText("₹3,97,430")).toBeInTheDocument();
  });
});
