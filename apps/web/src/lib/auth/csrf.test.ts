import { describe, expect, it } from "vitest";

import { CSRF_COOKIE, CSRF_HEADER, csrfCookieOptions, refreshCookieOptions } from "./cookies";
import { checkCsrf, newCsrfToken, timingSafeEqual } from "./csrf";

import type { NextRequest } from "next/server";

const APP_ORIGIN = "https://app.aurevia.test";

/** Minimal stand-in for the parts of NextRequest that checkCsrf reads. */
function makeRequest({
  headers = {},
  cookies = {},
}: {
  headers?: Record<string, string>;
  cookies?: Record<string, string>;
}): NextRequest {
  const lower = new Map(Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v]));
  return {
    headers: { get: (name: string) => lower.get(name.toLowerCase()) ?? null },
    cookies: {
      get: (name: string) => (name in cookies ? { name, value: cookies[name] } : undefined),
    },
  } as unknown as NextRequest;
}

describe("checkCsrf", () => {
  it("allows a same-origin request", () => {
    expect(
      checkCsrf(makeRequest({ headers: { "sec-fetch-site": "same-origin" } }), APP_ORIGIN),
    ).toBe(null);
  });

  it.each(["cross-site", "same-site", "none"])("rejects Sec-Fetch-Site: %s", (site) => {
    const failure = checkCsrf(makeRequest({ headers: { "sec-fetch-site": site } }), APP_ORIGIN);
    expect(failure).not.toBe(null);
    expect(failure?.reason).toContain(site);
  });

  it("falls back to Origin when Sec-Fetch-Site is absent", () => {
    expect(checkCsrf(makeRequest({ headers: { origin: APP_ORIGIN } }), APP_ORIGIN)).toBe(null);
    expect(
      checkCsrf(makeRequest({ headers: { origin: "https://evil.test" } }), APP_ORIGIN),
    ).not.toBe(null);
  });

  it("rejects a request with neither Sec-Fetch-Site nor Origin", () => {
    expect(checkCsrf(makeRequest({}), APP_ORIGIN)?.reason).toContain("missing Origin");
  });

  it("requires the double-submit header to match the cookie", () => {
    const token = "abc123";
    const same = { "sec-fetch-site": "same-origin" };

    expect(
      checkCsrf(
        makeRequest({
          headers: { ...same, [CSRF_HEADER]: token },
          cookies: { [CSRF_COOKIE]: token },
        }),
        APP_ORIGIN,
      ),
    ).toBe(null);

    expect(
      checkCsrf(
        makeRequest({
          headers: { ...same, [CSRF_HEADER]: "nope" },
          cookies: { [CSRF_COOKIE]: token },
        }),
        APP_ORIGIN,
      )?.reason,
    ).toContain("mismatch");

    expect(
      checkCsrf(makeRequest({ headers: same, cookies: { [CSRF_COOKIE]: token } }), APP_ORIGIN)
        ?.reason,
    ).toContain(CSRF_HEADER);
  });
});

describe("timingSafeEqual", () => {
  it("compares by value, not by reference or length shortcut", () => {
    expect(timingSafeEqual("abc", "abc")).toBe(true);
    expect(timingSafeEqual("abc", "abd")).toBe(false);
    expect(timingSafeEqual("abc", "ab")).toBe(false);
    expect(timingSafeEqual("", "")).toBe(true);
  });
});

describe("newCsrfToken", () => {
  it("returns a long, unpredictable, URL-safe token", () => {
    const a = newCsrfToken();
    expect(a).toMatch(/^[0-9a-f]{32}$/);
    expect(a).not.toBe(newCsrfToken());
  });
});

describe("cookie flags", () => {
  it("keeps the refresh token unreadable by scripts and scoped to the auth routes", () => {
    expect(refreshCookieOptions.httpOnly).toBe(true);
    expect(refreshCookieOptions.sameSite).toBe("strict");
    expect(refreshCookieOptions.path).toBe("/api/auth");
  });

  it("leaves the CSRF cookie readable, because the client must echo it back", () => {
    expect(csrfCookieOptions.httpOnly).toBe(false);
    expect(csrfCookieOptions.sameSite).toBe("strict");
  });
});
