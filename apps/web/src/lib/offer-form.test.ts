import { describe, expect, it } from "vitest";

import { emptyOfferForm, toOfferInput, validateOfferForm } from "./offer-form";

const valid = {
  title: "Diwali reel",
  brief: "One 60s reel walking through the store.",
  deliverables: ["INSTA_REEL" as const],
  amount: "8,000",
  deliverBy: "2026-12-20",
  message: "",
};

describe("offer form", () => {
  it("pre-fills deliverable, title and amount from a rate row", () => {
    const v = emptyOfferForm({ deliverable: "INSTA_REEL", pricePaise: 12_000_00 });
    expect(v.deliverables).toEqual(["INSTA_REEL"]);
    expect(v.amount).toBe("12000");
    expect(v.title).toBe("Instagram Reel");
    expect(emptyOfferForm().deliverables).toEqual([]);
  });

  it("flags every missing or bad field", () => {
    const errors = validateOfferForm(emptyOfferForm(), "2026-12-12");
    expect(errors).toEqual({
      title: "titleShort",
      brief: "briefShort",
      deliverables: "deliverablesRequired",
      amount: "amountRequired",
      deliverBy: "dateRequired",
    });
    expect(validateOfferForm({ ...valid, amount: "20000000" }, "2026-12-12").amount).toBe(
      "amountRange",
    );
    expect(validateOfferForm({ ...valid, deliverBy: "2026-12-12" }, "2026-12-12").deliverBy).toBe(
      "datePast",
    );
    expect(validateOfferForm(valid, "2026-12-12")).toEqual({});
  });

  it("builds the API input in paise with an end-of-day IST deadline", () => {
    const input = toOfferInput("c1", { ...valid, message: "  hi  " });
    expect(input.amountPaise).toBe(8_000_00);
    expect(input.deliverBy.toISOString()).toBe("2026-12-20T18:29:59.000Z");
    expect(input.message).toBe("hi");
    expect(toOfferInput("c1", valid).message).toBeNull();
  });
});
