import { createJobSchema, type BusinessJobDetail } from "@aurevia/shared";
import { describe, expect, it } from "vitest";

import {
  emptyJobWizard,
  endOfIstDay,
  firstInvalidStep,
  jobWizardFromDetail,
  toJobInput,
  validateJobStep,
  type JobWizardValues,
} from "./job-wizard";

const TODAY = "2026-12-12";

const filled = (over: Partial<JobWizardValues> = {}): JobWizardValues => ({
  ...emptyJobWizard(),
  title: "Winter menu reels",
  description: "Two reels showing our new winter menu.",
  deliverables: ["INSTA_REEL"],
  budgetMin: "5,000",
  budgetMax: "12000",
  applyBy: "2026-12-20",
  deliverBy: "2027-01-05",
  ...over,
});

describe("job wizard rules", () => {
  it("flags each step's missing fields", () => {
    const empty = emptyJobWizard();
    expect(validateJobStep("basics", empty, TODAY)).toEqual({
      title: "titleShort",
      description: "descriptionShort",
    });
    expect(validateJobStep("deliverables", empty, TODAY)).toEqual({
      deliverables: "deliverablesRequired",
    });
    expect(validateJobStep("budget", empty, TODAY)).toEqual({
      budgetMin: "budgetRequired",
      budgetMax: "budgetRequired",
      applyBy: "dateRequired",
      deliverBy: "dateRequired",
    });
    expect(firstInvalidStep(empty, TODAY)).toBe("basics");
    expect(firstInvalidStep(filled(), TODAY)).toBeNull();
  });

  it("checks budget order and range, and date order", () => {
    expect(validateJobStep("budget", filled({ budgetMin: "20000" }), TODAY)).toEqual({
      budgetMax: "budgetOrder",
    });
    expect(validateJobStep("budget", filled({ budgetMax: "20000000" }), TODAY)).toEqual({
      budgetMax: "budgetRange",
    });
    expect(validateJobStep("budget", filled({ budgetMin: "12.5" }), TODAY)).toEqual({
      budgetMin: "budgetRequired",
    });
    expect(validateJobStep("budget", filled({ applyBy: "2026-12-11" }), TODAY)).toEqual({
      applyBy: "applyByPast",
    });
    // today is allowed: the deadline is the end of the day
    expect(validateJobStep("budget", filled({ applyBy: TODAY }), TODAY)).toEqual({});
    expect(validateJobStep("budget", filled({ deliverBy: "2026-12-20" }), TODAY)).toEqual({
      deliverBy: "deliverAfterApply",
    });
    expect(validateJobStep("deliverables", filled({ creatorsNeeded: 0 }), TODAY)).toEqual({
      creatorsNeeded: "creatorsNeededRange",
    });
  });

  it("builds a payload the API schema accepts, with IST end-of-day deadlines", () => {
    const input = toJobInput(filled({ referenceFiles: [{ id: "media1", url: null }] }));
    expect(input).toMatchObject({
      budgetMinPaise: 500_000,
      budgetMaxPaise: 1_200_000,
      cityId: null,
      referenceMediaIds: ["media1"],
    });
    expect(input.applyBy.toISOString()).toBe("2026-12-20T18:29:59.000Z");
    expect(endOfIstDay("2027-01-05")).toBe("2027-01-05T18:29:59.000Z");
    const parsed = createJobSchema.safeParse({
      ...input,
      referenceMediaIds: [],
      saveAsDraft: true,
    });
    expect(parsed.success).toBe(true);
  });

  it("prefills from an existing job and round-trips", () => {
    const job = {
      id: "j1",
      title: "Winter menu reels",
      description: "Two reels showing our new winter menu.",
      deliverables: ["INSTA_REEL"],
      categoryIds: ["c1"],
      creatorTypeIds: ["t1"],
      city: { id: "city1", name: "Delhi", state: "Delhi" },
      creatorsNeeded: 2,
      budgetMinPaise: 500_000,
      budgetMaxPaise: 1_200_000,
      applyBy: "2026-12-20T18:29:59.000Z",
      deliverBy: "2027-01-05T18:29:59.000Z",
      referenceFiles: [{ id: "m1", url: "https://x/full.webp", thumbUrl: "https://x/t.webp" }],
    } as unknown as BusinessJobDetail;
    const values = jobWizardFromDetail(job);
    expect(values).toMatchObject({
      cityId: "city1",
      budgetMin: "5000",
      budgetMax: "12000",
      applyBy: "2026-12-20",
      deliverBy: "2027-01-05",
      referenceFiles: [{ id: "m1", url: "https://x/t.webp" }],
    });
    expect(toJobInput(values).applyBy.toISOString()).toBe(job.applyBy);
  });
});
