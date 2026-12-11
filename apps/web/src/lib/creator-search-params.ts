import {
  Availability,
  CREATOR_SEARCH_LIMITS,
  CREATOR_SEARCH_SORTS,
  Platform,
  type CreatorSearchSort,
} from "@aurevia/shared";

/**
 * Find-creators filters <-> URL. The URL is the source of truth so a search can be shared or
 * bookmarked. URL prices are in rupees (readable); the API takes paise.
 */
export interface CreatorSearchFilters {
  q?: string;
  cityId?: string;
  categoryId?: string;
  creatorTypeId?: string;
  platform?: Platform;
  followersMin?: number;
  followersMax?: number;
  /** Rupees. */
  priceMin?: number;
  /** Rupees. */
  priceMax?: number;
  languages: string[];
  verifiedOnly: boolean;
  availability?: Availability;
  sort: CreatorSearchSort;
}

export const DEFAULT_SORT: CreatorSearchSort = "relevant";

/** Follower-size presets; each maps to a followersMin/followersMax pair. */
export const FOLLOWER_BUCKETS = [
  { id: "nano", min: 1_000, max: 10_000 },
  { id: "micro", min: 10_000, max: 100_000 },
  { id: "mid", min: 100_000, max: 500_000 },
  { id: "macro", min: 500_000, max: 1_000_000 },
  { id: "mega", min: 1_000_000, max: undefined },
] as const;
export type FollowerBucketId = (typeof FOLLOWER_BUCKETS)[number]["id"];

const ID_RE = /^[a-z0-9]{8,40}$/i;
const LANG_RE = /^[a-z]{2,10}$/;

function id(value: string | null): string | undefined {
  return value && ID_RE.test(value) ? value : undefined;
}

function count(value: string | null): number | undefined {
  if (!value || !/^\d{1,12}$/.test(value)) return undefined;
  return Number(value);
}

function oneOf<T extends string>(value: string | null, allowed: readonly T[]): T | undefined {
  return value && (allowed as readonly string[]).includes(value) ? (value as T) : undefined;
}

export function parseCreatorSearchParams(params: URLSearchParams): CreatorSearchFilters {
  const q = params.get("q")?.trim().slice(0, CREATOR_SEARCH_LIMITS.qMax);
  const languages = [
    ...new Set(
      (params.get("languages") ?? "")
        .split(",")
        .map((l) => l.trim().toLowerCase())
        .filter((l) => LANG_RE.test(l)),
    ),
  ].slice(0, 8);
  return {
    q: q || undefined,
    cityId: id(params.get("cityId")),
    categoryId: id(params.get("categoryId")),
    creatorTypeId: id(params.get("creatorTypeId")),
    platform: oneOf(params.get("platform"), Object.values(Platform)),
    followersMin: count(params.get("followersMin")),
    followersMax: count(params.get("followersMax")),
    priceMin: count(params.get("priceMin")),
    priceMax: count(params.get("priceMax")),
    languages,
    verifiedOnly: params.get("verified") === "1",
    availability: oneOf(params.get("availability"), Object.values(Availability)),
    sort: oneOf(params.get("sort"), CREATOR_SEARCH_SORTS) ?? DEFAULT_SORT,
  };
}

/** Only set values go into the URL, in a stable order; the default sort is left out. */
export function toCreatorSearchParams(filters: CreatorSearchFilters): URLSearchParams {
  const out = new URLSearchParams();
  const put = (key: string, value: string | number | undefined) => {
    if (value !== undefined && value !== "") out.set(key, String(value));
  };
  put("q", filters.q);
  put("cityId", filters.cityId);
  put("categoryId", filters.categoryId);
  put("creatorTypeId", filters.creatorTypeId);
  put("platform", filters.platform);
  put("followersMin", filters.followersMin);
  put("followersMax", filters.followersMax);
  put("priceMin", filters.priceMin);
  put("priceMax", filters.priceMax);
  if (filters.languages.length) out.set("languages", filters.languages.join(","));
  if (filters.verifiedOnly) out.set("verified", "1");
  put("availability", filters.availability);
  if (filters.sort !== DEFAULT_SORT) out.set("sort", filters.sort);
  return out;
}

/** The GET /creators/search query (without cursor/limit). */
export function toCreatorSearchQuery(
  filters: CreatorSearchFilters,
): Record<string, string | number | boolean | undefined> {
  return {
    q: filters.q,
    cityId: filters.cityId,
    categoryId: filters.categoryId,
    creatorTypeId: filters.creatorTypeId,
    platform: filters.platform,
    followersMin: filters.followersMin,
    followersMax: filters.followersMax,
    priceMinPaise: filters.priceMin !== undefined ? filters.priceMin * 100 : undefined,
    priceMaxPaise: filters.priceMax !== undefined ? filters.priceMax * 100 : undefined,
    languages: filters.languages.length ? filters.languages.join(",") : undefined,
    verifiedOnly: filters.verifiedOnly || undefined,
    availability: filters.availability,
    sort: filters.sort,
  };
}

/** The follower preset matching the current range, if any. */
export function followerBucketOf(filters: CreatorSearchFilters): FollowerBucketId | undefined {
  return FOLLOWER_BUCKETS.find(
    (b) => b.min === filters.followersMin && b.max === filters.followersMax,
  )?.id;
}

/** Filter groups in use (search text and sort excluded): the "Filters (n)" badge. */
export function activeFilterCount(filters: CreatorSearchFilters): number {
  return [
    filters.cityId,
    filters.categoryId,
    filters.creatorTypeId,
    filters.platform,
    filters.followersMin !== undefined || filters.followersMax !== undefined ? 1 : undefined,
    filters.priceMin !== undefined || filters.priceMax !== undefined ? 1 : undefined,
    filters.languages.length ? 1 : undefined,
    filters.verifiedOnly ? 1 : undefined,
    filters.availability,
  ].filter((v) => v !== undefined).length;
}

/** Everything cleared except the search text and sort. */
export function clearFilters(filters: CreatorSearchFilters): CreatorSearchFilters {
  return { q: filters.q, sort: filters.sort, languages: [], verifiedOnly: false };
}
