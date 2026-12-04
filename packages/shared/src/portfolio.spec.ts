import { experienceSchema, reorderSchema, trainingSchema } from "./portfolio";

const base = {
  title: "Campaign face",
  organisation: "Chai Point",
  type: "BRAND_COLLAB",
  startDate: "2024-03-01",
};

describe("experienceSchema", () => {
  it("needs either an end date or isCurrent, never both", () => {
    expect(experienceSchema.safeParse(base).success).toBe(false);
    expect(experienceSchema.safeParse({ ...base, isCurrent: true }).success).toBe(true);
    expect(experienceSchema.safeParse({ ...base, endDate: "2024-09-30" }).success).toBe(true);
    expect(
      experienceSchema.safeParse({ ...base, isCurrent: true, endDate: "2024-09-30" }).success,
    ).toBe(false);
  });

  it("rejects an end before the start, a future start and an over-long description", () => {
    expect(experienceSchema.safeParse({ ...base, endDate: "2024-01-01" }).success).toBe(false);
    expect(
      experienceSchema.safeParse({ ...base, startDate: "2999-01-01", isCurrent: true }).success,
    ).toBe(false);
    expect(
      experienceSchema.safeParse({ ...base, isCurrent: true, description: "x".repeat(501) })
        .success,
    ).toBe(false);
  });
});

describe("reorderSchema", () => {
  it("wants unique, non-empty ids", () => {
    expect(reorderSchema.safeParse({ ids: [] }).success).toBe(false);
    expect(reorderSchema.safeParse({ ids: ["a", "a"] }).success).toBe(false);
    expect(reorderSchema.safeParse({ ids: ["a", "b"] }).success).toBe(true);
  });
});

describe("trainingSchema", () => {
  const ok = { name: "Content strategy", institute: "IIM Indore", year: 2023 };
  it("bounds the year and wants an http(s) credential link", () => {
    expect(trainingSchema.safeParse(ok).success).toBe(true);
    expect(trainingSchema.safeParse({ ...ok, year: 1979 }).success).toBe(false);
    expect(trainingSchema.safeParse({ ...ok, year: new Date().getFullYear() + 1 }).success).toBe(
      false,
    );
    expect(trainingSchema.safeParse({ ...ok, credentialUrl: "ftp://x" }).success).toBe(false);
    expect(
      trainingSchema.safeParse({ ...ok, credentialUrl: "https://coursera.org/verify/1" }).success,
    ).toBe(true);
  });
});
