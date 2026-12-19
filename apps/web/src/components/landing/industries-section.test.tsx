import { describe, expect, it, vi } from "vitest";

import { industryCards } from "./industries-section";

import type { LookupsResponse } from "@aurevia/shared";

vi.mock("@/lib/api/landing", () => ({ getLookups: () => Promise.resolve(null) }));

describe("industryCards", () => {
  it("searches the directory by the real category name when one matches", () => {
    const lookups = {
      categories: [{ id: "c1", slug: "food-drink", name: "Food & Drink" }],
    } as unknown as LookupsResponse;
    const cards = industryCards(lookups);
    expect(cards).toHaveLength(6);
    expect(cards[0]?.href).toBe("/creators?q=Food+%26+Drink");
    expect(cards[1]?.href).toBe("/creators?q=beauty");
  });

  it("falls back to the keyword when lookups are unavailable", () => {
    expect(industryCards(null).map((c) => c.href)).toEqual([
      "/creators?q=food",
      "/creators?q=beauty",
      "/creators?q=fitness",
      "/creators?q=fashion",
      "/creators?q=education",
      "/creators?q=home",
    ]);
  });
});
