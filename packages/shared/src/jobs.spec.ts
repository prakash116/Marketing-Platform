import { isNewJob, NEW_JOB_WINDOW_MS } from "./jobs";

describe("isNewJob", () => {
  const now = Date.parse("2026-12-14T12:00:00Z");

  it("is new within 48 hours of posting", () => {
    expect(isNewJob("2026-12-14T11:59:00Z", now)).toBe(true);
    expect(isNewJob(new Date(now - NEW_JOB_WINDOW_MS + 1000).toISOString(), now)).toBe(true);
  });

  it("is not new from 48 hours on", () => {
    expect(isNewJob(new Date(now - NEW_JOB_WINDOW_MS).toISOString(), now)).toBe(false);
    expect(isNewJob("2026-12-01T00:00:00Z", now)).toBe(false);
  });
});
