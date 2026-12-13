import { describe, expect, it } from "vitest";

import { defaultQuote } from "./job-quote";

describe("defaultQuote", () => {
  const job = { deliverables: ["INSTA_REEL", "INSTA_STORY"] as const, budgetMaxPaise: 500_000 };

  it("sums the creator's rates for the job's deliverables, cheapest per deliverable", () => {
    expect(
      defaultQuote({ ...job, deliverables: [...job.deliverables] }, [
        { deliverable: "INSTA_REEL", pricePaise: 300_000 },
        { deliverable: "INSTA_REEL", pricePaise: 250_000 },
        { deliverable: "INSTA_STORY", pricePaise: 100_000 },
        { deliverable: "YT_SHORT", pricePaise: 900_000 },
      ]),
    ).toEqual({ paise: 350_000, source: "rates" });
  });

  it("falls back to the top of the budget when no rate matches", () => {
    expect(defaultQuote({ ...job, deliverables: [...job.deliverables] }, [])).toEqual({
      paise: 500_000,
      source: "budget",
    });
    expect(defaultQuote({ ...job, deliverables: [...job.deliverables] }, undefined).source).toBe(
      "budget",
    );
  });
});
