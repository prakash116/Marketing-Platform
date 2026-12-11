"use client";

import { X } from "lucide-react";

import { followerBucketOf, type CreatorSearchFilters } from "@/lib/creator-search-params";

import { creatorSearchCopy as copy } from "./copy";

import type { LookupsResponse } from "@aurevia/shared";

interface Chip {
  key: string;
  label: string;
  clear: (f: CreatorSearchFilters) => CreatorSearchFilters;
}

function chipsFor(filters: CreatorSearchFilters, lookups: LookupsResponse | undefined): Chip[] {
  const chips: Chip[] = [];
  const nameOf = (list: { id: string; name: string }[] | undefined, id: string) =>
    list?.find((item) => item.id === id)?.name ?? "…";

  if (filters.cityId)
    chips.push({
      key: "city",
      label: nameOf(lookups?.cities, filters.cityId),
      clear: (f) => ({ ...f, cityId: undefined }),
    });
  if (filters.categoryId)
    chips.push({
      key: "category",
      label: nameOf(lookups?.categories, filters.categoryId),
      clear: (f) => ({ ...f, categoryId: undefined }),
    });
  if (filters.creatorTypeId)
    chips.push({
      key: "type",
      label: nameOf(lookups?.creatorTypes, filters.creatorTypeId),
      clear: (f) => ({ ...f, creatorTypeId: undefined }),
    });
  if (filters.platform) {
    const platform = filters.platform;
    chips.push({
      key: "platform",
      label: lookups?.platforms.find((p) => p.value === platform)?.label ?? platform,
      clear: (f) => ({ ...f, platform: undefined }),
    });
  }
  if (filters.followersMin !== undefined || filters.followersMax !== undefined) {
    const bucket = followerBucketOf(filters);
    chips.push({
      key: "followers",
      label: bucket
        ? copy.chipFollowers(copy.followerBuckets[bucket])
        : copy.chipFollowerRange(filters.followersMin, filters.followersMax),
      clear: (f) => ({ ...f, followersMin: undefined, followersMax: undefined }),
    });
  }
  if (filters.priceMin !== undefined || filters.priceMax !== undefined)
    chips.push({
      key: "price",
      label: copy.chipPriceRange(filters.priceMin, filters.priceMax),
      clear: (f) => ({ ...f, priceMin: undefined, priceMax: undefined }),
    });
  for (const code of filters.languages)
    chips.push({
      key: `lang-${code}`,
      label: lookups?.languages.find((l) => l.code === code)?.label ?? code,
      clear: (f) => ({ ...f, languages: f.languages.filter((l) => l !== code) }),
    });
  if (filters.availability)
    chips.push({
      key: "availability",
      label: copy.availabilityOptions[filters.availability],
      clear: (f) => ({ ...f, availability: undefined }),
    });
  if (filters.verifiedOnly)
    chips.push({
      key: "verified",
      label: copy.chipVerified,
      clear: (f) => ({ ...f, verifiedOnly: false }),
    });
  return chips;
}

/** Removable chips for every filter in use, plus "Clear all". */
export function ActiveFilters({
  filters,
  lookups,
  onChange,
  onClearAll,
}: {
  filters: CreatorSearchFilters;
  lookups: LookupsResponse | undefined;
  onChange: (next: CreatorSearchFilters) => void;
  onClearAll: () => void;
}) {
  const chips = chipsFor(filters, lookups);
  if (!chips.length) return null;
  return (
    <ul className="flex flex-wrap items-center gap-2">
      {chips.map((chip) => (
        <li key={chip.key}>
          <button
            type="button"
            onClick={() => onChange(chip.clear(filters))}
            aria-label={copy.removeFilter(chip.label)}
            className="inline-flex h-8 items-center gap-1.5 rounded-full border border-primary-border bg-primary-soft pr-2 pl-3 text-[13px] font-medium text-primary-soft-foreground outline-none hover:bg-primary-soft/70 focus-visible:ring-2 focus-visible:ring-ring"
          >
            {chip.label}
            <X className="size-3.5" aria-hidden="true" />
          </button>
        </li>
      ))}
      <li>
        <button
          type="button"
          onClick={onClearAll}
          className="h-8 rounded-md px-2 text-[13px] font-medium text-primary outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
        >
          {copy.clearAll}
        </button>
      </li>
    </ul>
  );
}
