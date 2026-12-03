import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { ROLE_COOKIE } from "@/lib/auth/role-cookie";

import { getAccessToken, useAuthStore } from "./auth-store";

import type { MeResponse } from "@aurevia/shared";

function fakeUser(activeRole: MeResponse["activeRole"]): MeResponse {
  return {
    id: "user_1",
    phone: "+919876543210",
    email: null,
    name: "Priya Sharma",
    status: "ACTIVE",
    roles: activeRole ? [activeRole] : [],
    activeRole,
    profiles: { creator: null, business: null },
    createdAt: new Date().toISOString(),
  };
}

function readRoleCookie(): string | undefined {
  const match = document.cookie.match(new RegExp(`(?:^|; )${ROLE_COOKIE}=([^;]*)`));
  return match?.[1];
}

describe("auth-store", () => {
  beforeEach(() => {
    useAuthStore.getState().clearSession();
    document.cookie = `${ROLE_COOKIE}=; path=/; max-age=0`;
  });

  afterEach(() => {
    useAuthStore.getState().clearSession();
    document.cookie = `${ROLE_COOKIE}=; path=/; max-age=0`;
  });

  it("starts with no session and not hydrated", () => {
    const state = useAuthStore.getState();
    expect(state.session).toBeNull();
    expect(state.hydrated).toBe(false);
    expect(getAccessToken()).toBeNull();
  });

  it("setSession stores the token, expiry and user", () => {
    const before = Date.now();
    useAuthStore.getState().setSession("tok_abc", 900, fakeUser("CREATOR"));

    const session = useAuthStore.getState().session;
    expect(session?.accessToken).toBe("tok_abc");
    expect(session?.user.activeRole).toBe("CREATOR");
    expect(getAccessToken()).toBe("tok_abc");
    // expiresAt is "now + ttl", not the ttl itself.
    expect(session?.expiresAt).toBeGreaterThanOrEqual(before + 900 * 1000);
  });

  it("setUser replaces the user but keeps the existing token, and is a no-op with no session", () => {
    useAuthStore.getState().setSession("tok_abc", 900, fakeUser("CREATOR"));
    useAuthStore.getState().setUser(fakeUser("BUSINESS"));
    expect(useAuthStore.getState().session?.accessToken).toBe("tok_abc");
    expect(useAuthStore.getState().session?.user.activeRole).toBe("BUSINESS");

    useAuthStore.getState().clearSession();
    useAuthStore.getState().setUser(fakeUser("CREATOR"));
    expect(useAuthStore.getState().session).toBeNull();
  });

  it("clearSession drops the session", () => {
    useAuthStore.getState().setSession("tok_abc", 900, fakeUser("CREATOR"));
    useAuthStore.getState().clearSession();
    expect(useAuthStore.getState().session).toBeNull();
    expect(getAccessToken()).toBeNull();
  });

  it("setHydrated flips the flag without touching the session", () => {
    useAuthStore.getState().setHydrated();
    expect(useAuthStore.getState().hydrated).toBe(true);
    expect(useAuthStore.getState().session).toBeNull();
  });

  it("keeps the non-sensitive role cookie in sync with the session's active role", () => {
    expect(readRoleCookie()).toBeUndefined();

    useAuthStore.getState().setSession("tok_abc", 900, fakeUser("CREATOR"));
    expect(readRoleCookie()).toBe("CREATOR");

    useAuthStore.getState().setUser(fakeUser("BUSINESS"));
    expect(readRoleCookie()).toBe("BUSINESS");

    useAuthStore.getState().clearSession();
    // max-age=0 deletes the cookie outright, so it is absent, not empty.
    expect(readRoleCookie()).toBeUndefined();
  });
});
