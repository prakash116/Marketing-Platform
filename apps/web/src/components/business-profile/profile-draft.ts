import {
  patchBusinessProfileSchema,
  type BusinessAccountType,
  type BusinessProfileMe,
  type BusinessSocials,
  type PatchBusinessProfileInput,
  type TeamSize,
} from "@aurevia/shared";

import { SOCIAL_FIELDS } from "@/components/business-onboarding/copy";

export type SocialKey = (typeof SOCIAL_FIELDS)[number]["key"];

/** Everything the text sections edit, as form strings. Shared so the preview updates live. */
export interface ProfileDraft {
  accountType: BusinessAccountType;
  businessName: string;
  slug: string;
  tagline: string;
  categoryId: string;
  cityId: string;
  about: string;
  website: string;
  foundedYear: string;
  teamSize: TeamSize | "";
  languages: string[];
  socials: Record<SocialKey, string>;
}

export type DraftSection = "basic" | "about" | "socials";

/** Draft fields each section owns (slug is saved by its own endpoint, but belongs to basic). */
export const SECTION_FIELDS = {
  basic: ["accountType", "businessName", "slug", "tagline", "categoryId", "cityId"],
  about: ["about", "website", "foundedYear", "teamSize", "languages"],
  socials: ["socials"],
} as const satisfies Record<DraftSection, readonly (keyof ProfileDraft)[]>;

export function draftFromProfile(profile: BusinessProfileMe): ProfileDraft {
  const s = profile.socials ?? {};
  return {
    accountType: profile.accountType,
    businessName: profile.businessName ?? "",
    slug: profile.slug ?? "",
    tagline: profile.tagline ?? "",
    categoryId: profile.category?.id ?? "",
    cityId: profile.city?.id ?? "",
    about: profile.about ?? "",
    website: profile.website ?? "",
    foundedYear: profile.foundedYear ? String(profile.foundedYear) : "",
    teamSize: profile.teamSize ?? "",
    languages: profile.languages,
    socials: Object.fromEntries(SOCIAL_FIELDS.map(({ key }) => [key, s[key] ?? ""])) as Record<
      SocialKey,
      string
    >,
  };
}

function same(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

/** Has the user changed anything in this section compared to the saved profile? */
export function isSectionDirty(
  section: DraftSection,
  draft: ProfileDraft,
  saved: ProfileDraft,
): boolean {
  return SECTION_FIELDS[section].some((field) => {
    if (field === "languages")
      return !same([...draft.languages].sort(), [...saved.languages].sort());
    return !same(draft[field], saved[field]);
  });
}

const orNull = (value: string) => value.trim() || null;

/** The PATCH body for one section (slug excluded: it has its own endpoint). */
export function sectionPatch(
  section: DraftSection,
  draft: ProfileDraft,
  cityState: (cityId: string) => string | undefined,
): PatchBusinessProfileInput {
  switch (section) {
    case "basic": {
      const state = draft.cityId ? cityState(draft.cityId) : undefined;
      return {
        accountType: draft.accountType,
        businessName: draft.businessName.trim(),
        tagline: orNull(draft.tagline),
        categoryId: draft.categoryId || null,
        cityId: draft.cityId || null,
        // Drives the CGST/SGST vs IGST split on invoices.
        ...(state ? { state } : {}),
      };
    }
    case "about":
      return {
        about: orNull(draft.about),
        website: orNull(draft.website),
        foundedYear: draft.foundedYear ? Number(draft.foundedYear) : null,
        teamSize: draft.teamSize || null,
        languages: draft.languages,
      };
    case "socials": {
      const socials: BusinessSocials = {};
      for (const { key } of SOCIAL_FIELDS) {
        const value = draft.socials[key].trim();
        if (value) socials[key] = value;
      }
      return { socials: Object.keys(socials).length ? socials : null };
    }
  }
}

export type FieldErrors = Partial<Record<string, string>>;

/** Validate a section patch with the shared schema; errors keyed by draft field (or social key). */
export function validateSection(
  patch: PatchBusinessProfileInput,
  messages: { nameRequired: string; website: string; founded: string },
): { ok: true; data: PatchBusinessProfileInput } | { ok: false; errors: FieldErrors } {
  const errors: FieldErrors = {};
  if (patch.businessName !== undefined && !patch.businessName) {
    errors.businessName = messages.nameRequired;
  }
  const parsed = patchBusinessProfileSchema.safeParse(patch);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[issue.path.length - 1] ?? issue.path[0]);
      if (errors[key]) continue;
      errors[key] =
        key === "website"
          ? messages.website
          : key === "foundedYear"
            ? messages.founded
            : key === "businessName"
              ? messages.nameRequired
              : issue.message;
    }
  }
  return Object.keys(errors).length || !parsed.success
    ? { ok: false, errors }
    : { ok: true, data: parsed.data };
}
