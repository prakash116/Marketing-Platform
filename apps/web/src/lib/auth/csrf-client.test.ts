import { afterEach, describe, expect, it } from "vitest";

import { CSRF_COOKIE, CSRF_HEADER } from "./cookies";
import { readCsrfCookie, withCsrfHeader } from "./csrf-client";

afterEach(() => {
  document.cookie = `${CSRF_COOKIE}=; path=/; max-age=0`;
});

describe("readCsrfCookie", () => {
  it("returns undefined before the cookie is ever minted", () => {
    expect(readCsrfCookie()).toBeUndefined();
  });

  it("reads and decodes the cookie's value", () => {
    document.cookie = `${CSRF_COOKIE}=abc%2F123; path=/`;
    expect(readCsrfCookie()).toBe("abc/123");
  });

  it("does not pick up an unrelated cookie with a similar-looking name", () => {
    document.cookie = "aurevia_csrf_extra=nope; path=/";
    expect(readCsrfCookie()).toBeUndefined();
  });
});

describe("withCsrfHeader", () => {
  it("adds no header when there is no cookie yet", () => {
    const headers = withCsrfHeader();
    expect(headers.has(CSRF_HEADER)).toBe(false);
  });

  it("copies the cookie into the double-submit header, preserving other headers", () => {
    document.cookie = `${CSRF_COOKIE}=tok123; path=/`;
    const headers = withCsrfHeader({ "Content-Type": "application/json" });
    expect(headers.get(CSRF_HEADER)).toBe("tok123");
    expect(headers.get("Content-Type")).toBe("application/json");
  });
});
