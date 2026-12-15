import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { landingCopy } from "@/app/(marketing)/copy";
import { MotionProvider } from "@/components/motion/motion-provider";

import { HeroChips, heroChips } from "./hero-chips";

import type { LookupsResponse } from "@aurevia/shared";

const lookups = {
  categories: [
    { id: "c1", name: "Food & Restaurants" },
    { id: "c2", name: "Beauty & Salon" },
  ],
  cities: [],
  creatorTypes: [],
  languages: [],
  platforms: [],
  deliverables: [],
} as unknown as LookupsResponse;

describe("heroChips", () => {
  it("searches categories by their full lookup name and falls back without lookups", () => {
    const withLookups = heroChips(lookups);
    expect(withLookups[0]).toEqual({ label: "Food", href: "/creators?q=Food+%26+Restaurants" });
    expect(withLookups[1]?.href).toBe("/creators?q=Beauty+%26+Salon");
    expect(withLookups[2]?.href).toBe("/creators?q=Fitness");
    expect(heroChips(null)[0]?.href).toBe("/creators?q=Food");
  });

  it("price, verified and city chips carry their filters", () => {
    const hrefs = Object.fromEntries(heroChips(null).map((c) => [c.label, c.href]));
    expect(hrefs[landingCopy.hero.chips.under5k]).toBe("/creators?priceMax=5000");
    expect(hrefs[landingCopy.hero.chips.verified]).toBe("/creators?verifiedOnly=true");
    expect(hrefs[landingCopy.hero.chips.delhi]).toBe("/creators?city=Delhi");
  });

  it("renders every chip as a link inside a labelled nav", () => {
    render(
      <MotionProvider>
        <HeroChips chips={heroChips(null)} />
      </MotionProvider>,
    );
    const nav = screen.getByRole("navigation", { name: landingCopy.hero.chips.label });
    expect(nav.querySelectorAll("a")).toHaveLength(8);
    expect(screen.getByRole("link", { name: "Verified" })).toHaveAttribute(
      "href",
      "/creators?verifiedOnly=true",
    );
  });
});
