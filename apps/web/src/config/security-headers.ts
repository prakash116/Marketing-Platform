import { env, isDev, isProd } from "./env";

/**
 * Security headers for the web app.
 *
 * The CSP is **nonce-based** and therefore emitted from `proxy.ts` (Next.js 16's
 * renamed middleware), not from `next.config.ts`: a nonce has to be minted per
 * request, which `headers()` cannot do. Everything that is the same on every
 * response lives in `staticSecurityHeaders` and is applied by `next.config.ts`.
 *
 * The CSP is deliberately NOT also set in `next.config.ts`. When two CSP headers
 * are present a browser enforces both, so a second static policy would intersect
 * with this one and block the very scripts the nonce is meant to allow.
 *
 * Trade-off: a nonce forces dynamic rendering, so `cacheComponents` (PPR) and
 * `partialPrefetching` are off. `experimental.sri` (hash-based CSP) is the
 * alternative that keeps pages static — see docs/security.md.
 */

function toWebSocketOrigin(httpOrigin: string): string {
  return httpOrigin.replace(/^http/, "ws");
}

/** `undefined` origins are dropped rather than emitted as the string "undefined". */
function origins(...urls: (string | undefined)[]): string[] {
  return urls.flatMap((url) => (url ? [new URL(url).origin] : []));
}

const apiOrigin = new URL(env.NEXT_PUBLIC_API_URL).origin;
const mediaOrigins = origins(env.NEXT_PUBLIC_MEDIA_CDN_URL);
const analyticsOrigins = env.NEXT_PUBLIC_POSTHOG_KEY ? origins(env.NEXT_PUBLIC_POSTHOG_HOST) : [];
// Sentry reports go to the ingest host encoded in the DSN.
const sentryOrigins = origins(env.NEXT_PUBLIC_SENTRY_DSN);

/**
 * Builds the policy. `nonce` is omitted only for the static export (GitHub Pages
 * preview), which has no server to mint one.
 */
export function buildContentSecurityPolicy(nonce?: string): string {
  const scriptSrc = ["'self'"];
  if (nonce) {
    // 'strict-dynamic' lets the nonced Next.js runtime load its own chunks, which
    // means the host allow-list below is ignored by modern browsers for scripts.
    scriptSrc.push(`'nonce-${nonce}'`, "'strict-dynamic'");
  } else {
    scriptSrc.push("'unsafe-inline'");
  }
  if (isDev) {
    // React Refresh and server-stack reconstruction use eval in development only.
    scriptSrc.push("'unsafe-eval'");
  }

  const directives: Record<string, string[]> = {
    "default-src": ["'self'"],
    "script-src": scriptSrc,
    // Tailwind and next/font emit inline <style>; Next.js does not nonce all of
    // them, so style-src keeps 'unsafe-inline'. Styles cannot exfiltrate data the
    // way scripts can, and script-src stays strict.
    "style-src": ["'self'", "'unsafe-inline'"],
    "img-src": ["'self'", "blob:", "data:", ...mediaOrigins],
    "font-src": ["'self'", "data:"],
    "connect-src": [
      "'self'",
      apiOrigin,
      toWebSocketOrigin(apiOrigin),
      ...mediaOrigins,
      ...analyticsOrigins,
      ...sentryOrigins,
      ...(isDev ? ["ws://localhost:*"] : []),
    ],
    "media-src": ["'self'", "blob:", ...mediaOrigins],
    "worker-src": ["'self'", "blob:"],
    "manifest-src": ["'self'"],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'"],
    "frame-src": ["'none'"],
    "frame-ancestors": ["'none'"],
  };

  if (isProd) {
    directives["upgrade-insecure-requests"] = [];
  }

  return Object.entries(directives)
    .map(([directive, values]) => (values.length ? `${directive} ${values.join(" ")}` : directive))
    .join("; ");
}

export interface Header {
  key: string;
  value: string;
}

/** Applied to every route by `next.config.ts`. None of these depend on the request. */
export const staticSecurityHeaders: Header[] = [
  // 1 year, subdomains included. `preload` is safe only once every subdomain is
  // HTTPS-only; it is set because the API and web are both behind nginx + TLS.
  { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains; preload" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Redundant with frame-ancestors 'none' for modern browsers, kept for old ones.
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
  { key: "Origin-Agent-Cluster", value: "?1" },
  {
    key: "Permissions-Policy",
    value: [
      "camera=()",
      "microphone=()",
      "geolocation=()",
      "payment=()",
      "usb=()",
      "magnetometer=()",
      "gyroscope=()",
      "accelerometer=()",
      "display-capture=()",
      "browsing-topics=()",
    ].join(", "),
  },
];

/**
 * Static export only (GitHub Pages): no server, so no nonce and no proxy. The
 * preview therefore ships a weaker, `unsafe-inline` policy via a <meta> tag's
 * equivalent header. Never used by the real deployment.
 */
export const staticExportSecurityHeaders: Header[] = [
  { key: "Content-Security-Policy", value: buildContentSecurityPolicy() },
  ...staticSecurityHeaders,
];
