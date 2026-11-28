import { NextResponse } from "next/server";

import { buildContentSecurityPolicy } from "@/config/security-headers";

import type { NextRequest } from "next/server";

/**
 * Per-request Content-Security-Policy with a fresh script nonce.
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
