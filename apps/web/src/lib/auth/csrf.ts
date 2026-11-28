import { CSRF_COOKIE, CSRF_HEADER } from "./cookies";

import type { NextRequest } from "next/server";

/**
 * Cross-site request rejection for the cookie-bearing auth routes.
 *
 * Two independent checks, because neither covers every browser on its own:
 *
 * 1. `Sec-Fetch-Site` — set by the browser, unspoofable by page script. This is
 *    the strongest signal, but older browsers omit it.
 * 2. Origin / double-submit token — the fallback when (1) is missing.
 *
 * A request only has to fail one check to be rejected.
 */

export type CsrfFailure = { reason: string };

/** `null` means the request is same-site and may proceed. */
export function checkCsrf(request: NextRequest, appOrigin: string): CsrfFailure | null {
  const fetchSite = request.headers.get("sec-fetch-site");

  if (fetchSite) {
    // "same-origin" is a fetch from our own page. "none" is a direct navigation,
    // which can never be a state-changing POST from another site's form.
    if (fetchSite !== "same-origin") {
      return { reason: `cross-site request rejected (Sec-Fetch-Site: ${fetchSite})` };
    }
  } else {
    // No Sec-Fetch-Site: fall back to Origin, which browsers always send on POST.
    const origin = request.headers.get("origin");
    if (!origin) return { reason: "missing Origin on a state-changing request" };
    if (origin !== appOrigin) {
      return { reason: "cross-site request rejected (Origin mismatch)" };
    }
  }

  // Double-submit: the token in the header must equal the one in the cookie. An
  // attacker on another origin can neither read our cookie nor set our header.
  const cookieToken = request.cookies.get(CSRF_COOKIE)?.value;
  const headerToken = request.headers.get(CSRF_HEADER);
  if (cookieToken) {
    if (!headerToken) return { reason: `missing ${CSRF_HEADER}` };
    if (!timingSafeEqual(cookieToken, headerToken)) {
      return { reason: "CSRF token mismatch" };
    }
  }

  return null;
}

/** Constant-time compare so a mismatch cannot be found one character at a time. */
export function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export function newCsrfToken(): string {
  return crypto.randomUUID().replace(/-/g, "");
}
