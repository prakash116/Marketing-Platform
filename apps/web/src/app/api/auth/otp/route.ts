import { NextResponse } from "next/server";

import { CSRF_COOKIE, csrfCookieOptions } from "@/lib/auth/cookies";
import { newCsrfToken } from "@/lib/auth/csrf";
import { callApi, guardCsrf, readJson, upstreamUnavailable } from "@/lib/auth/proxy-to-api";

import type { NextRequest } from "next/server";

/**
 * POST /api/auth/otp — ask the API to send a login code.
 *
 * No token is involved, but it is still rate-limited state change, so it gets
 * the same cross-site rejection as the rest of the auth routes. This is also
 * where the browser is handed its CSRF token for the calls that follow.
 */
export async function POST(request: NextRequest) {
  const rejected = guardCsrf(request);
  if (rejected) return rejected;

  try {
    const { status, payload } = await callApi({
      path: "/auth/otp/send",
      body: await readJson(request),
    });

    const response = NextResponse.json(payload, { status });
    if (!request.cookies.get(CSRF_COOKIE)) {
      response.cookies.set(CSRF_COOKIE, newCsrfToken(), csrfCookieOptions);
    }
    return response;
  } catch {
    return upstreamUnavailable();
  }
}
