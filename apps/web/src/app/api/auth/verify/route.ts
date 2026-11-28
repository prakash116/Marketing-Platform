import { NextResponse } from "next/server";

import {
  CSRF_COOKIE,
  csrfCookieOptions,
  REFRESH_COOKIE,
  refreshCookieOptions,
} from "@/lib/auth/cookies";
import { newCsrfToken } from "@/lib/auth/csrf";
import {
  callApi,
  guardCsrf,
  readJson,
  splitRefreshToken,
  upstreamUnavailable,
} from "@/lib/auth/proxy-to-api";

import type { NextRequest } from "next/server";

/**
 * POST /api/auth/verify — exchange the OTP for tokens.
 *
 * The API returns both tokens in its JSON. The refresh token is moved into an
 * httpOnly cookie here and stripped from the response, so the browser only ever
 * sees the short-lived access token (which it keeps in memory).
 */
export async function POST(request: NextRequest) {
  const rejected = guardCsrf(request);
  if (rejected) return rejected;

  try {
    const { status, payload } = await callApi({
      path: "/auth/otp/verify",
      body: await readJson(request),
    });

    const { refreshToken, safePayload } = splitRefreshToken(payload);
    const response = NextResponse.json(safePayload, { status });

    if (refreshToken) {
      response.cookies.set(REFRESH_COOKIE, refreshToken, refreshCookieOptions);
      // Rotate the CSRF token whenever the session changes, so a token captured
      // before login cannot be replayed against the new session.
      response.cookies.set(CSRF_COOKIE, newCsrfToken(), csrfCookieOptions);
    }

    return response;
  } catch {
    return upstreamUnavailable();
  }
}
