import { NextResponse } from "next/server";

import { expiredRefreshCookieOptions, REFRESH_COOKIE } from "@/lib/auth/cookies";
import { callApi, guardCsrf, readJson } from "@/lib/auth/proxy-to-api";

import type { NextRequest } from "next/server";

/**
 * POST /api/auth/logout — revoke the session and clear the cookie.
 *
 * The cookie is cleared even when the API call fails: a client that asked to be
 * logged out must end up logged out locally regardless of what upstream says.
 */
export async function POST(request: NextRequest) {
  const rejected = guardCsrf(request);
  if (rejected) return rejected;

  const body = await readJson(request);
  const candidate =
    typeof body === "object" && body !== null
      ? (body as { accessToken?: unknown }).accessToken
      : undefined;
  const accessToken = typeof candidate === "string" && candidate ? candidate : undefined;

  try {
    await callApi({ path: "/auth/logout", body: {}, accessToken });
  } catch {
    // Deliberately ignored: see above.
  }

  const response = NextResponse.json({ success: true, data: null }, { status: 200 });
  response.cookies.set(REFRESH_COOKIE, "", expiredRefreshCookieOptions);
  return response;
}
