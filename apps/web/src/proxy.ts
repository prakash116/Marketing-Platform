import { UserRole } from "@aurevia/shared";
import { NextResponse } from "next/server";

import { buildContentSecurityPolicy } from "@/config/security-headers";
import { ROLE_COOKIE } from "@/lib/auth/role-cookie";
import { roleHomePath } from "@/lib/auth/role-routes";

import type { NextRequest } from "next/server";

/** `/creator/**`, `/business/**`, `/admin/**` each need their matching role. */
const ROLE_ROUTE_PREFIXES: { prefix: string; role: UserRole }[] = [
  { prefix: "/creator", role: UserRole.CREATOR },
  { prefix: "/business", role: UserRole.BUSINESS },
  { prefix: "/admin", role: UserRole.ADMIN },
];

/**
 * Per-request Content-Security-Policy with a fresh script nonce, plus an
 * **optimistic** role check in front of `/creator`, `/business` and `/admin`.
 *
 * "Optimistic" per Next's own authentication guide: this only reads the
 * non-httpOnly `aurevia_role` cookie (`lib/auth/role-cookie.ts`) for a quick
 * redirect, exactly the pattern `docs/creator-dashboard-audit.md`'s "Design
 * decision: role-gating without a role cookie" section settled on. The real
 * authorization boundary stays the API's `@Roles()` guard on every request —
 * spoofing this cookie only lands on a client-side route that 403s on its
 * first data fetch, never on real data.
 *
 * Next.js reads the nonce out of the `Content-Security-Policy` request header we
 * set here and applies it to its own framework and page scripts, so no component
 * has to thread it through manually. `x-nonce` is exposed for the rare case a
 * Server Component needs to nonce a <Script> of its own.
 *
 * This file is Next.js 16's `proxy.ts` — the former `middleware.ts`. The function
 * must be named `proxy` (or be the default export); `middleware` is not picked up.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const match = ROLE_ROUTE_PREFIXES.find(
    ({ prefix }) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
  if (match) {
    const currentRole = request.cookies.get(ROLE_COOKIE)?.value;
    if (!currentRole) {
      const url = new URL("/login", request.url);
      url.searchParams.set("next", pathname);
      return NextResponse.redirect(url);
    }
    if (currentRole !== match.role) {
      return NextResponse.redirect(new URL(roleHomePath(currentRole), request.url));
    }
  }

  // crypto.randomUUID is available in the edge/node runtimes Next.js uses here.
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const csp = buildContentSecurityPolicy(nonce);

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", csp);
  return response;
}

export const config = {
  matcher: [
    {
      /*
       * Everything except API route handlers (they return JSON, and a CSP on a
       * JSON response does nothing), Next.js static assets, the image optimizer
       * and the favicon. Prefetches are skipped too: they do not render a
       * document, so minting a nonce for them only wastes work and would let a
       * prefetched payload carry a nonce that no longer matches the real request.
       */
      source: "/((?!api|_next/static|_next/image|favicon.ico).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
