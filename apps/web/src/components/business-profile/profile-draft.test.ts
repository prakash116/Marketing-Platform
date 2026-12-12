import { describe, expect, it } from "vitest";

import { draftFromProfile, isSectionDirty, sectionPatch, validateSection } from "./profile-draft";

import type { BusinessProfileMe } from "@aurevia/shared";

const profile = {
  id: "b1",
  slug: "spice-route",
  slugChangeAllowedAt: null,
  businessName: "Spice Route",
  accountType: "BUSINESS",
  category: { id: "cat1", slug: "food", name: "Food" },
  city: { id: "city1", name: "Pune", state: "Maharashtra" },
  state: "Maharashtra",
  addressLine: "12 Private Lane",
  logoUrl: null,
  coverUrl: null,
  tagline: null,
  about: "We cook.",
  website: null,
  socials: { instagram: "@spice" },
  foundedYear: 2019,
  teamSize: null,
  languages: ["hi", "en"],
  verificationStatus: "NONE",
  status: "ACTIVE",
  onboardingStep: 5,
  onboardingCompleted: true,
  completionPercent: 70,
  visibility: { openJobs: true, collaborations: true, connections: true, stats: true },
} as BusinessProfileMe;

const messages = { nameRequired: "name", website: "website", founded: "founded" };

describe("profile draft", () => {
  it("turns the profile into form strings", () => {
    const d = draftFromProfile(profile);
    expect(d.foundedYear).toBe("2019");
    expect(d.tagline).toBe("");
    expect(d.socials).toEqual({
      instagram: "@spice",
      youtube: "",
      facebook: "",
      linkedin: "",
      x: "",
    });
  });

  it("tracks dirtiness per section, ignoring language order", () => {
    const saved = draftFromProfile(profile);
    const draft = { ...saved, tagline: "New", languages: ["en", "hi"] };
    expect(isSectionDirty("basic", draft, saved)).toBe(true);
    expect(isSectionDirty("about", draft, saved)).toBe(false);
    expect(isSectionDirty("socials", draft, saved)).toBe(false);
    expect(isSectionDirty("about", { ...saved, languages: ["en"] }, saved)).toBe(true);
  });

  it("builds section patches with blanks as null and the city's state", () => {
    const d = { ...draftFromProfile(profile), tagline: "  ", about: "" };
    expect(sectionPatch("basic", d, () => "Maharashtra")).toEqual({
      accountType: "BUSINESS",
      businessName: "Spice Route",
      tagline: null,
      categoryId: "cat1",
      cityId: "city1",
      state: "Maharashtra",
    });
    expect(sectionPatch("about", d, () => undefined)).toMatchObject({
      about: null,
      foundedYear: 2019,
      teamSize: null,
    });
    expect(sectionPatch("socials", d, () => undefined)).toEqual({
      socials: { instagram: "@spice" },
    });
    const empty = { ...d, socials: { ...d.socials, instagram: " " } };
    expect(sectionPatch("socials", empty, () => undefined)).toEqual({ socials: null });
  });

  it("validates with the shared schema and friendly messages", () => {
    expect(validateSection({ businessName: "" }, messages)).toEqual({
      ok: false,
      errors: { businessName: "name" },
    });
    const bad = validateSection({ website: "spice.in", foundedYear: 1800 }, messages);
    expect(bad).toEqual({ ok: false, errors: { website: "website", foundedYear: "founded" } });
    expect(validateSection({ website: "https://spice.in" }, messages)).toEqual({
      ok: true,
      data: { website: "https://spice.in" },
    });
  });
});
