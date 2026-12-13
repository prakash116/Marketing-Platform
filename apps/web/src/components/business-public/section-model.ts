import type { PageSection } from "@/components/public/page-section-nav";

import { businessPageCopy as copy } from "./copy";

import type { PublicBusinessProfile } from "@aurevia/shared";

export const BUSINESS_SECTION_IDS = {
  about: "about",
  openJobs: "open-jobs",
  collaborations: "collaborations",
  reviews: "reviews",
  connections: "connections",
} as const;

export type BusinessSectionKey = keyof typeof BUSINESS_SECTION_IDS;

/**
 * The sections the page renders, in order. Sections the owner hid are dropped (the API also
 * empties their data); collaborations and connections are left out while empty, since an
 * empty list says nothing useful. Open jobs and reviews stay, with an empty state, because
 * "nothing open right now" is itself an answer creators look for.
 */
export function businessSections(profile: PublicBusinessProfile): BusinessSectionKey[] {
  const keys: BusinessSectionKey[] = ["about"];
  if (profile.sections.openJobs) keys.push("openJobs");
  if (profile.sections.collaborations && profile.collaborations.length) {
    keys.push("collaborations");
  }
  keys.push("reviews");
  if (profile.sections.connections && profile.connections > 0) keys.push("connections");
  return keys;
}

export function businessNavSections(keys: BusinessSectionKey[]): PageSection[] {
  return keys.map((key) => ({ id: BUSINESS_SECTION_IDS[key], label: copy.sections[key] }));
}
