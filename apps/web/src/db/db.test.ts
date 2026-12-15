import { describe, expect, it } from "vitest";

import { getIcon } from "@/components/icons/icon-registry";

import { siteHeaderRecord } from "./site-header";

/* Guards for the header record. When the real API replaces it, keep these as a contract test. */

describe("site header record", () => {
  const { nav, about } = siteHeaderRecord;
  const allItems = nav.flatMap((item) => (item.kind === "menu" ? [item, ...item.items] : [item]));

  it("gives every item a title and every link an absolute path", () => {
    for (const item of allItems) {
      expect(item.title.trim()).not.toBe("");
      if ("href" in item) expect(item.href).toMatch(/^\//);
    }
  });

  it("has 6 features, each with an icon and a description", () => {
    const features = nav.find((item) => item.kind === "menu" && item.id === "features");
    expect(features?.kind === "menu" && features.items).toHaveLength(6);
    if (features?.kind !== "menu") return;
    for (const item of features.items) {
      expect(getIcon(item.icon)).toBeDefined();
      expect(item.description).toBeTruthy();
    }
  });

  it("has no duplicate hrefs within a navigation level", () => {
    const topLevelHrefs = nav.flatMap((item) => (item.kind === "link" ? [item.href] : []));
    expect(new Set(topLevelHrefs).size).toBe(topLevelHrefs.length);
    for (const item of nav) {
      if (item.kind !== "menu") continue;
      const hrefs = item.items.map((link) => link.href);
      expect(new Set(hrefs).size).toBe(hrefs.length);
    }
  });

  it("only uses icon names the frontend knows", () => {
    for (const item of nav) {
      if (item.kind !== "menu") continue;
      expect(getIcon(item.promo.icon), item.promo.icon).toBeDefined();
      for (const link of item.items) expect(getIcon(link.icon), link.icon).toBeDefined();
    }
    expect(getIcon(about.icon)).toBeDefined();
  });

  it("lists About as a top-level link and has exactly one menu that holds it", () => {
    expect(nav.some((item) => item.kind === "link" && item.href === about.href)).toBe(true);
    expect(nav.filter((item) => item.kind === "menu" && item.holdsAbout)).toHaveLength(1);
  });
});
