import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useAuthStore } from "@/stores/auth-store";

import { refreshAccessToken } from "./refresh";

import type { MeResponse } from "@aurevia/shared";

function fakeUser(): MeResponse {
  return {
    id: "user_1",
    phone: "+919876543210",
    email: null,
    name: "Priya Sharma",
    status: "ACTIVE",
    roles: ["CREATOR"],
    activeRole: "CREATOR",
    profiles: { creator: null, business: null },
    createdAt: new Date().toISOString(),
  };
}

function jsonResponse(body: unknown, ok = true): Response {
  return {
    ok,
    json: () => Promise.resolve(body),
  } as Response;
}

describe("refreshAccessToken", () => {
  beforeEach(() => {
    useAuthStore.getState().clearSession();
    vi.stubGlobal("fetch", vi.fn());
  });

  afterEach(() => {
    useAuthStore.getState().clearSession();
    vi.unstubAllGlobals();
  });

  it("calls POST /api/auth/refresh with credentials and returns the new tokens", async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValue(
      jsonResponse({
        success: true,
        data: { accessToken: "new_token", accessTokenExpiresIn: 900 },
      }),
    );

    const result = await refreshAccessToken();

    expect(result).toEqual({ accessToken: "new_token", accessTokenExpiresIn: 900 });
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/auth/refresh",
      expect.objectContaining({ method: "POST", credentials: "include" }),
    );
  });

  it("updates the store's token in place when a session already exists, keeping the user", () => {
    useAuthStore.getState().setSession("old_token", 900, fakeUser());
    vi.mocked(fetch).mockResolvedValue(
      jsonResponse({
        success: true,
        data: { accessToken: "new_token", accessTokenExpiresIn: 900 },
      }),
    );

    return refreshAccessToken().then(() => {
      const session = useAuthStore.getState().session;
      expect(session?.accessToken).toBe("new_token");
      expect(session?.user.id).toBe("user_1");
    });
  });

  it("does not create a session out of thin air when there was none before", async () => {
    vi.mocked(fetch).mockResolvedValue(
      jsonResponse({
        success: true,
        data: { accessToken: "new_token", accessTokenExpiresIn: 900 },
      }),
    );

    await refreshAccessToken();
    expect(useAuthStore.getState().session).toBeNull();
  });

  it("clears the session and returns null on a non-OK response (expired/revoked cookie)", async () => {
    useAuthStore.getState().setSession("old_token", 900, fakeUser());
    vi.mocked(fetch).mockResolvedValue(jsonResponse({ success: false }, false));

    const result = await refreshAccessToken();

    expect(result).toBeNull();
    expect(useAuthStore.getState().session).toBeNull();
  });

  it("treats 204 (no refresh cookie, signed out) as no session", async () => {
    useAuthStore.getState().setSession("old_token", 900, fakeUser());
    vi.mocked(fetch).mockResolvedValue(new Response(null, { status: 204 }));

    const result = await refreshAccessToken();

    expect(result).toBeNull();
    expect(useAuthStore.getState().session).toBeNull();
  });

  it("clears the session and returns null when the response has no data (missing cookie)", async () => {
    useAuthStore.getState().setSession("old_token", 900, fakeUser());
    vi.mocked(fetch).mockResolvedValue(
      jsonResponse({ success: false, error: { code: "UNAUTHORIZED" } }),
    );

    const result = await refreshAccessToken();

    expect(result).toBeNull();
    expect(useAuthStore.getState().session).toBeNull();
  });

  it("returns null without throwing when the network call itself fails", async () => {
    vi.mocked(fetch).mockRejectedValue(new Error("network down"));
    await expect(refreshAccessToken()).resolves.toBeNull();
  });
});
