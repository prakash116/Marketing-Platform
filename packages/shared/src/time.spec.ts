import { formatIST, toISTDateString } from "./time";

describe("IST helpers", () => {
  it("shifts UTC to the IST calendar date", () => {
    // 20:00 UTC is 01:30 the next day in IST
    expect(toISTDateString("2026-01-31T20:00:00Z")).toBe("2026-02-01");
  });

  it("formats date-time in IST", () => {
    expect(formatIST("2026-01-31T20:00:00Z")).toMatch(/1 Feb 2026/);
  });
});
