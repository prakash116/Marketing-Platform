import { describe, expect, it } from "vitest";

import { splitRefreshToken } from "./split-refresh-token";

describe("splitRefreshToken", () => {
  it("removes the refresh token from the payload the browser receives", () => {
    const apiResponse = {
      success: true,
      data: {
        accessToken: "access-123",
        accessTokenExpiresIn: 900,
        refreshToken: "refresh-SECRET",
        refreshTokenExpiresAt: "2027-01-01T00:00:00.000Z",
        isNewUser: false,
        user: { id: "usr_1", phone: "+919876543210" },
      },
    };

    const { refreshToken, safePayload } = splitRefreshToken(apiResponse);

    expect(refreshToken).toBe("refresh-SECRET");
    // The guarantee: the secret appears nowhere in what is sent to the client.
    expect(JSON.stringify(safePayload)).not.toContain("refresh-SECRET");
    // The key itself is gone. refreshTokenExpiresAt stays: it is only a
    // timestamp, and the client needs it to know when to call /refresh.
    const data = (safePayload as { data: Record<string, unknown> }).data;
    expect(Object.keys(data)).not.toContain("refreshToken");
    expect(data.refreshTokenExpiresAt).toBe("2027-01-01T00:00:00.000Z");
    // Everything else survives untouched.
    expect(safePayload).toEqual({
      success: true,
      data: {
        accessToken: "access-123",
        accessTokenExpiresIn: 900,
        refreshTokenExpiresAt: "2027-01-01T00:00:00.000Z",
        isNewUser: false,
        user: { id: "usr_1", phone: "+919876543210" },
      },
    });
  });

  it("does not mutate the original payload", () => {
    const apiResponse = { success: true, data: { refreshToken: "t", accessToken: "a" } };
    splitRefreshToken(apiResponse);
    expect(apiResponse.data.refreshToken).toBe("t");
  });

  it("passes through payloads that carry no token", () => {
    for (const payload of [
      undefined,
      null,
      "error",
      { success: false, error: { code: "OTP_INVALID" } },
      { success: true, data: { accessToken: "a" } },
      { success: true, data: null },
    ]) {
      const { refreshToken, safePayload } = splitRefreshToken(payload);
      expect(refreshToken).toBe(undefined);
      expect(safePayload).toEqual(payload);
    }
  });

  it("ignores a non-string refreshToken rather than coercing it", () => {
    const { refreshToken, safePayload } = splitRefreshToken({
      success: true,
      data: { refreshToken: 42, accessToken: "a" },
    });
    expect(refreshToken).toBe(undefined);
    // It is still stripped: a malformed token must not reach the client either.
    expect(safePayload).toEqual({ success: true, data: { accessToken: "a" } });
  });
});
