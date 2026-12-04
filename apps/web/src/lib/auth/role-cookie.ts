/**
 * `proxy.ts` cannot read the in-memory access token (it never leaves the
 * browser's JS heap — see `stores/auth-store.ts`), so it has no way to decode a
 * role for its optimistic `/creator|business|admin` redirects. This cookie is
 * the documented workaround (`docs/creator-dashboard-audit.md` → "Design
 * decision: role-gating without a role cookie"): a plain, readable UX hint, kept
 * in sync with the session by `auth-store.ts`. It carries no authority — the
 * API's `@Roles()` guard is the only real boundary, so spoofing this cookie only
 * gets you a client-side route that 403s on its first data fetch.
 */
export const ROLE_COOKIE = "aurevia_role";

const MAX_AGE_SECONDS = 30 * 24 * 60 * 60;

export function setRoleCookie(role: string | null): void {
  if (typeof document === "undefined") return;
  document.cookie = role
    ? `${ROLE_COOKIE}=${role}; path=/; samesite=lax; max-age=${MAX_AGE_SECONDS}`
    : `${ROLE_COOKIE}=; path=/; samesite=lax; max-age=0`;
}

export function readRoleCookie(): string | null {
  const entry = document.cookie.split("; ").find((part) => part.startsWith(`${ROLE_COOKIE}=`));
  return entry?.slice(ROLE_COOKIE.length + 1) || null;
}
