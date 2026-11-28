/**
 * Separates the refresh token from the API's `{ success, data }` envelope.
 *
 * This is the single point that enforces "the refresh token never reaches the
 * browser": the route handlers put the returned token in an httpOnly cookie and
 * send `safePayload` — which no longer contains it — to the client. Kept in its
 * own module, free of `server-only`, so it can be unit-tested directly.
 */
export function splitRefreshToken(payload: unknown): {
  refreshToken: string | undefined;
  safePayload: unknown;
} {
  if (typeof payload !== "object" || payload === null || !("data" in payload)) {
    return { refreshToken: undefined, safePayload: payload };
  }
  const envelope = payload as { data?: unknown };
  const data = envelope.data;
  if (typeof data !== "object" || data === null || !("refreshToken" in data)) {
    return { refreshToken: undefined, safePayload: payload };
  }

  const { refreshToken, ...rest } = data as Record<string, unknown> & { refreshToken?: unknown };
  return {
    refreshToken: typeof refreshToken === "string" ? refreshToken : undefined,
    safePayload: { ...envelope, data: rest },
  };
}
