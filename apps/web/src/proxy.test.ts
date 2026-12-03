import { describe, expect, it } from "vitest";

import { ROLE_COOKIE } from "@/lib/auth/role-cookie";

import { proxy } from "./proxy";

import type { NextRequest } from "next/server";

const ORIGIN = "https://app.aurevia.test";

/** Minimal stand-in for the parts of NextRequest that `proxy()` reads. */
function makeRequest(pathname: string, role?: string): NextRequest {
  const url = `${ORIGIN}${pathname}`;
  return {
    nextUrl: { pathname },
    url,
    headers: new Headers(),
    cookies: {
      get: (name: string) =>
        name === ROLE_COOKIE && role !== undefined ? { name, value: role } : undefined,
    },
  } as unknown as NextRequest;
}

describe("proxy: role gating", () => {
  it("sends an anonymous visitor to /login with a next= redirect, for every protected prefix", () => {
    for (const prefix of ["/creator", "/business", "/admin"]) {
      const response = proxy(makeRequest(`${prefix}/settings`));
      expect(response.status).toBe(307);
      const location = new URL(response.headers.get("location")!);
      expect(location.pathname).toBe("/login");
      expect(location.searchParams.get("next")).toBe(`${prefix}/settings`);
    }
  });

  it("lets a matching role through to its own area", () => {
    const response = proxy(makeRequest("/creator/jobs", "CREATOR"));
    expect(response.status).not.toBe(307);
    expect(response.headers.get("location")).toBeNull();
  });

  it("redirects a signed-in user with the wrong role to their own home instead of 403ing", () => {
    const toBusinessArea = proxy(makeRequest("/business/jobs", "CREATOR"));
    expect(new URL(toBusinessArea.headers.get("location")!).pathname).toBe("/creator");

    const toAdminArea = proxy(makeRequest("/admin/payments", "BUSINESS"));
    expect(new URL(toAdminArea.headers.get("location")!).pathname).toBe("/business");
  });

  it("leaves unrelated routes alone", () => {
    for (const path of ["/login", "/creators", "/creators/featured"]) {
      const response = proxy(makeRequest(path));
      expect(response.headers.get("location")).toBeNull();
    }
  });
});
