import { beforeEach, describe, expect, it, vi } from "vitest";

import { CONSENT_STORAGE_KEY, hasAnalyticsConsent, readConsent, writeConsent } from "./consent";

describe("analytics consent", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("defaults to unknown, and unknown is NOT consent", () => {
    expect(readConsent()).toBe("unknown");
    // The property that matters: a first-time visitor is not tracked.
    expect(hasAnalyticsConsent()).toBe(false);
  });

  it("only treats an explicit grant as consent", () => {
    writeConsent("granted");
    expect(readConsent()).toBe("granted");
    expect(hasAnalyticsConsent()).toBe(true);

    writeConsent("denied");
    expect(readConsent()).toBe("denied");
    expect(hasAnalyticsConsent()).toBe(false);
  });

  it("ignores a value it did not write", () => {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, "yes-please");
    expect(readConsent()).toBe("unknown");
    expect(hasAnalyticsConsent()).toBe(false);
  });

  it("stays untracked when localStorage throws", () => {
    const getItem = vi.spyOn(window.localStorage, "getItem").mockImplementation(() => {
      throw new Error("blocked in private mode");
    });

    expect(readConsent()).toBe("unknown");
    expect(hasAnalyticsConsent()).toBe(false);
    getItem.mockRestore();
  });

  it("does not throw when a write is blocked", () => {
    const setItem = vi.spyOn(window.localStorage, "setItem").mockImplementation(() => {
      throw new Error("quota");
    });
    expect(() => writeConsent("granted")).not.toThrow();
    setItem.mockRestore();
  });
});
