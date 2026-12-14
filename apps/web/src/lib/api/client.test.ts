import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { refreshAccessToken } from "@/lib/auth/refresh";
import { getAccessToken } from "@/stores/auth-store";

import { api, ApiError } from "./client";

vi.mock("@/stores/auth-store", () => ({ getAccessToken: vi.fn() }));
vi.mock("@/lib/auth/refresh", () => ({ refreshAccessToken: vi.fn() }));

function jsonResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: new Headers({ "content-type": "application/json" }),
    json: () => Promise.resolve(body),
  } as Response;
}

describe("api()", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it("without auth: true, never attaches an Authorization header", async () => {
    vi.mocked(fetch).mockResolvedValue(jsonResponse({ success: true, data: { ok: true } }));

    await api("/public/thing");

    const [, init] = vi.mocked(fetch).mock.calls[0]!;
    const headers = new Headers(init?.headers);
    expect(headers.has("Authorization")).toBe(false);
    expect(getAccessToken).not.toHaveBeenCalled();
  });

  it("with auth: true, attaches the current access token as a Bearer header", async () => {
    vi.mocked(getAccessToken).mockReturnValue("tok_abc");
    vi.mocked(fetch).mockResolvedValue(jsonResponse({ success: true, data: { ok: true } }));

    await api("/creators/me", { auth: true });

    const [, init] = vi.mocked(fetch).mock.calls[0]!;
    const headers = new Headers(init?.headers);
    expect(headers.get("Authorization")).toBe("Bearer tok_abc");
  });

  it("on a 401 with auth: true, refreshes once and retries with the new token", async () => {
    vi.mocked(getAccessToken).mockReturnValue("expired_token");
    vi.mocked(refreshAccessToken).mockResolvedValue({
      accessToken: "fresh_token",
      accessTokenExpiresIn: 900,
    });
    vi.mocked(fetch)
      .mockResolvedValueOnce(jsonResponse({ success: false, error: { code: "UNAUTHORIZED" } }, 401))
      .mockResolvedValueOnce(jsonResponse({ success: true, data: { ok: true } }));

    const result = await api<{ success: true; data: { ok: boolean } }>("/creators/me", {
      auth: true,
    });

    expect(result.data.ok).toBe(true);
    expect(refreshAccessToken).toHaveBeenCalledTimes(1);
    expect(fetch).toHaveBeenCalledTimes(2);
    const [, retryInit] = vi.mocked(fetch).mock.calls[1]!;
    expect(new Headers(retryInit?.headers).get("Authorization")).toBe("Bearer fresh_token");
  });

  it("on a 401 when the refresh itself fails, throws the original 401 without a second request", async () => {
    vi.mocked(getAccessToken).mockReturnValue("expired_token");
    vi.mocked(refreshAccessToken).mockResolvedValue(null);
    vi.mocked(fetch).mockResolvedValue(
      jsonResponse({ success: false, error: { code: "UNAUTHORIZED" } }, 401),
    );

    await expect(api("/creators/me", { auth: true })).rejects.toMatchObject({
      status: 401,
    });
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("never retries a non-401 error, even with auth: true", async () => {
    vi.mocked(getAccessToken).mockReturnValue("tok_abc");
    vi.mocked(fetch).mockResolvedValue(
      jsonResponse({ success: false, error: { code: "VALIDATION_ERROR" } }, 422),
    );

    await expect(api("/creators/me", { auth: true })).rejects.toBeInstanceOf(ApiError);
    expect(refreshAccessToken).not.toHaveBeenCalled();
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("surfaces the code and message from the API's error envelope", async () => {
    vi.mocked(fetch).mockResolvedValue(
      jsonResponse(
        { success: false, error: { code: "CONFLICT", message: "A request is already pending" } },
        409,
      ),
    );

    await expect(api("/connections", { method: "POST", body: {} })).rejects.toMatchObject({
      status: 409,
      code: "CONFLICT",
      message: "A request is already pending",
    });
  });

  it("falls back to a status message when the body has none", async () => {
    vi.mocked(fetch).mockResolvedValue(jsonResponse({}, 500));

    await expect(api("/x")).rejects.toMatchObject({
      status: 500,
      message: "Request failed with status 500",
    });
  });
});
