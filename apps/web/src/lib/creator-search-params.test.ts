import { describe, expect, it } from "vitest";

import {
  activeFilterCount,
  clearFilters,
  followerBucketOf,
  parseCreatorSearchParams,
  toCreatorSearchParams,
  toCreatorSearchQuery,
} from "./creator-search-params";

const CITY = "clx0cityabcdefgh1234";

describe("creator search params", () => {
  it("round-trips every filter through the URL", () => {
    const url = new URLSearchParams(
      `q=food&cityId=${CITY}&platform=INSTAGRAM&followersMin=10000&followersMax=100000` +
        "&priceMin=2000&priceMax=15000&languages=hi,en&verified=1&availability=OPEN&sort=rating",
    );
    const filters = parseCreatorSearchParams(url);
    expect(filters).toMatchObject({
      q: "food",
      cityId: CITY,
      platform: "INSTAGRAM",
      followersMin: 10_000,
      followersMax: 100_000,
      priceMin: 2000,
      priceMax: 15_000,
      languages: ["hi", "en"],
      verifiedOnly: true,
      availability: "OPEN",
      sort: "rating",
    });
    expect(parseCreatorSearchParams(toCreatorSearchParams(filters))).toEqual(filters);
  });

  it("drops junk instead of sending it to the API", () => {
    const filters = parseCreatorSearchParams(
      new URLSearchParams(
        "cityId=../x&platform=MYSPACE&followersMin=-5&priceMax=abc&sort=random&languages=hi,,EN,h1&availability=maybe",
      ),
    );
    expect(filters).toEqual({
      q: undefined,
      cityId: undefined,
      categoryId: undefined,
      creatorTypeId: undefined,
      platform: undefined,
      followersMin: undefined,
      followersMax: undefined,
      priceMin: undefined,
      priceMax: undefined,
      languages: ["hi", "en"],
      verifiedOnly: false,
      availability: undefined,
      sort: "relevant",
    });
  });

  it("leaves the default sort and empty values out of the URL", () => {
    const params = toCreatorSearchParams(parseCreatorSearchParams(new URLSearchParams("q=")));
    expect(params.toString()).toBe("");
  });

  it("converts rupees to paise and joins languages for the API", () => {
    const query = toCreatorSearchQuery(
      parseCreatorSearchParams(new URLSearchParams("priceMin=500&languages=hi,ta")),
    );
    expect(query).toMatchObject({ priceMinPaise: 50_000, languages: "hi,ta", sort: "relevant" });
    expect(query.priceMaxPaise).toBeUndefined();
    expect(query.verifiedOnly).toBeUndefined();
  });

  it("counts filter groups and recognises follower presets", () => {
    const filters = parseCreatorSearchParams(
      new URLSearchParams(
        `q=x&cityId=${CITY}&followersMin=1000000&priceMin=1&priceMax=9&verified=1&sort=followers`,
      ),
    );
    expect(activeFilterCount(filters)).toBe(4);
    expect(followerBucketOf(filters)).toBe("mega");
    const cleared = clearFilters(filters);
    expect(activeFilterCount(cleared)).toBe(0);
    expect(cleared).toMatchObject({ q: "x", sort: "followers" });
  });
});
