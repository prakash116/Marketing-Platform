import { CSRF_COOKIE, CSRF_HEADER } from "./cookies";

/**
 * Browser-side half of the double-submit check in `lib/auth/csrf.ts`: read the
 * (deliberately non-httpOnly) CSRF cookie and copy it into the header the
 * `/api/auth/*` route handlers compare it against. `undefined` before the
 * first `/api/auth/otp` call ever mints the cookie — those routes tolerate a
 * missing header exactly once, for that reason.
 */
export function readCsrfCookie(): string | undefined {
  if (typeof document === "undefined") return undefined;
  const match = document.cookie.match(new RegExp(`(?:^|; )${CSRF_COOKIE}=([^;]*)`));
  const value = match?.[1];
  return value ? decodeURIComponent(value) : undefined;
}

export function withCsrfHeader(headers: HeadersInit = {}): Headers {
  const result = new Headers(headers);
  const token = readCsrfCookie();
  if (token) result.set(CSRF_HEADER, token);
  return result;
}
