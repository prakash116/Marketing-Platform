import { type LookupsResponse, type PublicStats } from "@aurevia/shared";

import { landingCopy } from "@/app/(marketing)/copy";

const copy = landingCopy.trust;

/** The marquee chips: real cities and categories when the lookups load, a static list otherwise. */
export function trustChips(lookups: LookupsResponse | null): readonly string[] {
  if (!lookups) return copy.fallbackChips;
  const cities = lookups.cities.slice(0, 10).map((c) => c.name);
  const categories = lookups.categories.filter((c) => c.name !== "Other").map((c) => c.name);
  const chips = [...cities, ...categories];
  return chips.length >= 6 ? chips : copy.fallbackChips;
}

export function statTiles(stats: PublicStats) {
  return [
    {
      key: "creators",
      label: copy.stats.creators,
      value: stats.creators,
      format: "count" as const,
    },
    {
      key: "businesses",
      label: copy.stats.businesses,
      value: stats.businesses,
      format: "count" as const,
    },
    {
      key: "jobsPosted",
      label: copy.stats.jobsPosted,
      value: stats.jobsPosted,
      format: "count" as const,
    },
    {
      key: "paidOut",
      label: copy.stats.paidOut,
      value: stats.paidOutPaise,
      format: "inr" as const,
    },
  ] as const;
}
