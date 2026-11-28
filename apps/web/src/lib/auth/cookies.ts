import { isDev } from "@/config/env";

/**
 * Auth cookie rules.
 *
 * The refresh token is the long-lived credential, so it is the only thing kept
 * in a cookie — `httpOnly`, so no script can read it, not even after an XSS.
 * The **access token never touches a cookie or localStorage**: the client holds
 * it in memory only and asks `/api/auth/refresh` for a new one after a reload.
 */

export const REFRESH_COOKIE = "aurevia_rt";
export const CSRF_COOKIE = "aurevia_csrf";
export const CSRF_HEADER = "x-csrf-token";

/** Mirrors JWT_REFRESH_TTL on the API (30d). */
const REFRESH_MAX_AGE_SECONDS = 30 * 24 * 60 * 60;

/**
 * `path` is the narrowest that still works: only the route handlers under
 * /api/auth ever need the refresh token, so no other request carries it.
 *
 * `sameSite: "strict"` is safe here even though it blocks cross-site
 * navigation: every auth call is a same-origin `fetch` from our own page, which
 * counts as same-site, so the cookie is still sent.
 *
 * `secure` is off only in local development, where the dev server is plain HTTP
 * and a Secure cookie would silently never be stored.
 */
export const refreshCookieOptions = {
  httpOnly: true,
  secure: !isDev,
  sameSite: "strict",
  path: "/api/auth",
  maxAge: REFRESH_MAX_AGE_SECONDS,
  ...(process.env.AUTH_COOKIE_DOMAIN ? { domain: process.env.AUTH_COOKIE_DOMAIN } : {}),
} as const;

/**
 * The CSRF cookie is deliberately readable by scripts: the double-submit pattern
 * needs the client to copy it into a request header. It carries no authority on
 * its own — it only proves the request came from a page on this origin.
 */
export const csrfCookieOptions = {
  httpOnly: false,
  secure: !isDev,
  sameSite: "strict",
  path: "/",
  maxAge: REFRESH_MAX_AGE_SECONDS,
} as const;

/** Options for deleting a cookie: same attributes, zero lifetime. */
export const expiredRefreshCookieOptions = { ...refreshCookieOptions, maxAge: 0 } as const;
