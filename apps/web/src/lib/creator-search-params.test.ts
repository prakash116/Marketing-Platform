import { describe, expect, it } from "vitest";

import {
  activeFilterCount,
  clearFilters,
  DEFAULT_SORT,
  followerBucketOf,
  parseCreatorSearchParams,
  toCreatorSearchParams,
  toCreatorSearchQuery,
  type CreatorSearchFilters,
} from "./creator-search-params";

const CITY = "cmxcity00000000001";

describe("parseCreatorSearchParams", () => {
  it("reads every filter and drops values that are not valid", () => {
    const filters = parseCreatorSearchParams(
      new URLSearchParams({
        q: "  food reel  ",
        cityId: CITY,
        categoryId: "not an id!",
        platform: "INSTAGRAM",
        followersMin: "10000",
        followersMax: "abc",
        priceMin: "500",
        languages: "hi, EN,hi,x1",
        verified: "1",
        availability: "nonsense",
        sort: "followers",
      }),
    );
    expect(filters).toEqual({
      q: "food reel",
      cityId: CITY,
      categoryId: undefined,
      creatorTypeId: undefined,
      platform: "INSTAGRAM",
      followersMin: 10_000,
      followersMax: undefined,
      priceMin: 500,
      priceMax: undefined,
      languages: ["hi", "en"],
      verifiedOnly: true,
      availability: undefined,
      sort: "followers",
    });
  });

  it("falls back to the default sort and no filters", () => {
    const filters = parseCreatorSearchParams(new URLSearchParams());
    expect(filters.sort).toBe(DEFAULT_SORT);
    expect(filters.languages).toEqual([]);
    expect(filters.verifiedOnly).toBe(false);
    expect(activeFilterCount(filters)).toBe(0);
  });
});

describe("toCreatorSearchParams / toCreatorSearchQuery", () => {
  const filters: CreatorSearchFilters = {
    q: "reel",
    cityId: CITY,
    priceMin: 500,
    priceMax: 2000,
    languages: ["hi", "en"],
    verifiedOnly: true,
    sort: DEFAULT_SORT,
  };

  it("round-trips through the URL and leaves the default sort out", () => {
    const params = toCreatorSearchParams(filters);
    expect(params.get("sort")).toBeNull();
    expect(params.get("languages")).toBe("hi,en");
    expect(params.get("verified")).toBe("1");
    expect(parseCreatorSearchParams(params)).toEqual({
      ...filters,
      categoryId: undefined,
      creatorTypeId: undefined,
      platform: undefined,
      followersMin: undefined,
      followersMax: undefined,
      availability: undefined,
    });
  });

  it("sends rupees to the API as paise", () => {
    const query = toCreatorSearchQuery(filters);
    expect(query.priceMinPaise).toBe(50_000);
    expect(query.priceMaxPaise).toBe(200_000);
    expect(query.verifiedOnly).toBe(true);
    expect(query.languages).toBe("hi,en");
    expect(toCreatorSearchQuery(clearFilters(filters)).verifiedOnly).toBeUndefined();
  });
});

describe("follower buckets and counts", () => {
  it("recognises a preset range and counts filter groups", () => {
    const filters = parseCreatorSearchParams(
      new URLSearchParams({ followersMin: "10000", followersMax: "100000", cityId: CITY }),
    );
    expect(followerBucketOf(filters)).toBe("micro");
    expect(activeFilterCount(filters)).toBe(2);
    expect(followerBucketOf({ ...filters, followersMax: 99 })).toBeUndefined();
  });

  it("clearFilters keeps only the text and sort", () => {
    const cleared = clearFilters({
      q: "x",
      cityId: CITY,
      languages: ["hi"],
      verifiedOnly: true,
      sort: "followers",
    });
    expect(cleared).toEqual({ q: "x", sort: "followers", languages: [], verifiedOnly: false });
  });
});
