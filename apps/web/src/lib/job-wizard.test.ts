import { JOB_LIMITS } from "@aurevia/shared";
import { describe, expect, it } from "vitest";

import {
  emptyJobWizard,
  endOfIstDay,
  firstInvalidStep,
  jobWizardFromDetail,
  rupees,
  toJobInput,
  validateJobStep,
  type JobWizardValues,
} from "./job-wizard";

import type { BusinessJobDetail } from "@aurevia/shared";

const TODAY = "2026-12-14";
const minRupees = JOB_LIMITS.budgetMinPaise / 100;
const maxRupees = JOB_LIMITS.budgetMaxPaise / 100;

function valid(): JobWizardValues {
  return {
    ...emptyJobWizard(),
    title: "Menu reel",
    description: "A 30 second reel of three dishes.",
    deliverables: ["INSTA_REEL"],
    budgetMin: String(minRupees + 500),
    budgetMax: "₹3,000",
    applyBy: "2026-12-20",
    deliverBy: "2026-12-31",
  };
}

describe("rupees", () => {
  it("accepts typed money and rejects anything else", () => {
    expect(rupees("12,000")).toBe(12_000);
    expect(rupees("₹ 500")).toBe(500);
    expect(rupees("12.5")).toBeNull();
    expect(rupees("")).toBeNull();
    expect(rupees("1234567890")).toBeNull();
  });
});

describe("validateJobStep", () => {
  it("passes a complete job on every step", () => {
    expect(firstInvalidStep(valid(), TODAY)).toBeNull();
  });

  it("checks the basics step", () => {
    expect(validateJobStep("basics", { ...valid(), title: " ab ", description: "short" })).toEqual({
      title: "titleShort",
      description: "descriptionShort",
    });
  });

  it("checks deliverables and the creator count", () => {
    expect(
      validateJobStep("deliverables", { ...valid(), deliverables: [], creatorsNeeded: 51 }),
    ).toEqual({ deliverables: "deliverablesRequired", creatorsNeeded: "creatorsNeededRange" });
    expect(validateJobStep("deliverables", { ...valid(), creatorsNeeded: 1.5 })).toEqual({
      creatorsNeeded: "creatorsNeededRange",
    });
  });

  it("checks the budget range, order and dates", () => {
    expect(
      validateJobStep(
        "budget",
        { ...valid(), budgetMin: "", budgetMax: String(maxRupees + 1) },
        TODAY,
      ),
    ).toEqual({ budgetMin: "budgetRequired", budgetMax: "budgetRange" });
    expect(
      validateJobStep("budget", { ...valid(), budgetMin: "3000", budgetMax: "2000" }, TODAY),
    ).toEqual({ budgetMax: "budgetOrder" });
    expect(
      validateJobStep("budget", { ...valid(), applyBy: "2026-12-01", deliverBy: "" }, TODAY),
    ).toEqual({ applyBy: "applyByPast", deliverBy: "dateRequired" });
    expect(validateJobStep("budget", { ...valid(), deliverBy: "2026-12-20" }, TODAY)).toEqual({
      deliverBy: "deliverAfterApply",
    });
    expect(firstInvalidStep({ ...valid(), applyBy: "" }, TODAY)).toBe("budget");
  });
});

describe("payload and prefill", () => {
  it("toJobInput converts rupees to paise and days to end-of-day IST", () => {
    const input = toJobInput({ ...valid(), referenceFiles: [{ id: "m1", url: null }] });
    expect(input.budgetMinPaise).toBe((minRupees + 500) * 100);
    expect(input.budgetMaxPaise).toBe(300_000);
    expect(input.applyBy.toISOString()).toBe("2026-12-20T18:29:59.000Z");
    expect(input.referenceMediaIds).toEqual(["m1"]);
    expect(endOfIstDay("2026-01-01")).toBe("2026-01-01T18:29:59.000Z");
  });

  it("jobWizardFromDetail maps an existing job back into the form", () => {
    const job = {
      title: "Menu reel",
      description: "desc",
      categoryIds: ["c1"],
      city: { id: "city1", name: "Delhi", state: "Delhi" },
      deliverables: ["INSTA_REEL"],
      creatorTypeIds: [],
      creatorsNeeded: 2,
      budgetMinPaise: 150_000,
      budgetMaxPaise: 300_049,
      applyBy: "2026-12-20T18:29:59.000Z",
      deliverBy: "2026-12-31T18:29:59.000Z",
      referenceFiles: [{ id: "m1", url: "u", thumbUrl: "t" }],
    } as unknown as BusinessJobDetail;
    const values = jobWizardFromDetail(job);
    expect(values).toMatchObject({
      cityId: "city1",
      budgetMin: "1500",
      budgetMax: "3000",
      applyBy: "2026-12-20",
      deliverBy: "2026-12-31",
      referenceFiles: [{ id: "m1", url: "t" }],
    });
  });
});
