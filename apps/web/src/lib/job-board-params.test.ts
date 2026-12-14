import { describe, expect, it } from "vitest";

import {
  activeJobFilterCount,
  parseJobBoardParams,
  toJobBoardApiQuery,
  toJobBoardParams,
} from "./job-board-params";

const CITY = "cmcity00000000001";
const CAT = "cmcat000000000001";

describe("job board params", () => {
  it("round-trips through the URL in a stable order, leaving out the default sort", () => {
    const filters = parseJobBoardParams(
      new URLSearchParams(
        `sort=budget_high&posted=7d&budgetMax=5000&budgetMin=1000&deliverable=INSTA_REEL&categoryId=${CAT}&cityId=${CITY}&q=+reel+`,
      ),
    );
    expect(filters).toEqual({
      q: "reel",
      cityId: CITY,
      remote: false,
      categoryId: CAT,
      creatorTypeId: undefined,
      deliverable: "INSTA_REEL",
      budgetMin: 1000,
      budgetMax: 5000,
      postedWithin: "7d",
      sort: "budget_high",
    });
    expect(toJobBoardParams(filters).toString()).toBe(
      `q=reel&cityId=${CITY}&categoryId=${CAT}&deliverable=INSTA_REEL&budgetMin=1000&budgetMax=5000&posted=7d&sort=budget_high`,
    );
    expect(toJobBoardParams({ ...filters, sort: "newest" }).has("sort")).toBe(false);
  });

  it("accepts Next's searchParams record and drops junk", () => {
    expect(
      parseJobBoardParams({
        q: ["a", "b"],
        cityId: "../etc",
        deliverable: "TIKTOK_DANCE",
        budgetMin: "-5",
        posted: "1y",
        sort: "random",
      }),
    ).toEqual({
      q: undefined,
      cityId: undefined,
      remote: false,
      categoryId: undefined,
      creatorTypeId: undefined,
      deliverable: undefined,
      budgetMin: undefined,
      budgetMax: undefined,
      postedWithin: undefined,
      sort: "newest",
    });
  });

  it("remote wins over a city", () => {
    const filters = parseJobBoardParams({ remote: "1", cityId: CITY });
    expect(filters.remote).toBe(true);
    expect(filters.cityId).toBeUndefined();
    expect(toJobBoardParams({ ...filters, cityId: CITY }).toString()).toBe("remote=1");
  });

  it("builds the API query with budgets in paise and the cursor", () => {
    const filters = parseJobBoardParams({ budgetMin: "1500", remote: "1", posted: "24h" });
    const query = new URLSearchParams(toJobBoardApiQuery(filters, "cur1"));
    expect(query.get("budgetMin")).toBe("150000");
    expect(query.get("remote")).toBe("true");
    expect(query.get("postedWithin")).toBe("24h");
    expect(query.get("cursor")).toBe("cur1");
    expect(query.get("sort")).toBe("newest");
  });

  it("counts active filters, with budget min/max as one", () => {
    expect(activeJobFilterCount(parseJobBoardParams({ q: "x", sort: "apply_by" }))).toBe(0);
    expect(
      activeJobFilterCount(
        parseJobBoardParams({ remote: "1", budgetMin: "1", budgetMax: "9", posted: "7d" }),
      ),
    ).toBe(3);
  });
});
