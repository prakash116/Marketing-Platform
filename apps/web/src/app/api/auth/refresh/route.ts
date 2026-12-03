import { NextResponse } from "next/server";

import {
  expiredRefreshCookieOptions,
  REFRESH_COOKIE,
  refreshCookieOptions,
} from "@/lib/auth/cookies";
import {
  callApi,
  guardCsrf,
  splitRefreshToken,
  upstreamUnavailable,
} from "@/lib/auth/proxy-to-api";

import type { NextRequest } from "next/server";

/**
 * POST /api/auth/refresh — mint a new access token from the cookie.
 *
 * The refresh token is read from the httpOnly cookie, never from the request
 * body, so a cross-site caller cannot supply one. The API rotates the token on
 * every use, so the cookie is rewritten with the new value.
 */
export async function POST(request: NextRequest) {
  const rejected = guardCsrf(request);
  if (rejected) return rejected;

  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;
  if (!refreshToken) {
    // Not signed in is a normal state on every public page load, not an error:
    // 204 tells the client "no session" without a failed request in the console.
    return new NextResponse(null, { status: 204 });
  }

  try {
    const { status, payload } = await callApi({ path: "/auth/refresh", body: { refreshToken } });

    const { refreshToken: rotated, safePayload } = splitRefreshToken(payload);
    const response = NextResponse.json(safePayload, { status });

    if (rotated) {
      response.cookies.set(REFRESH_COOKIE, rotated, refreshCookieOptions);
    } else if (status === 401 || status === 403) {
      // The token was rejected (expired, revoked, or reused). Drop the cookie so
      // the client stops retrying with a credential that will never work again.
      response.cookies.set(REFRESH_COOKIE, "", expiredRefreshCookieOptions);
    }

    return response;
  } catch {
    return upstreamUnavailable();
  }
}
