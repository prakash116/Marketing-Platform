import bundleAnalyzer from "@next/bundle-analyzer";
// @sentry/nextjs v11 moved withSentryConfig to the ./config subpath; importing
// it from the package root resolves to the runtime SDK, which does not export it.
import { withSentryConfig } from "@sentry/nextjs/config";

// Importing env validates every NEXT_PUBLIC_* variable, so a missing or
// malformed one fails the build here rather than a page at runtime.
import { env } from "./src/config/env";
import { staticExportSecurityHeaders, staticSecurityHeaders } from "./src/config/security-headers";

import type { NextConfig } from "next";

const isGithubPages = process.env.GITHUB_PAGES === "true";

/** `https://cdn.example.com/media` -> a next/image remote pattern. */
function mediaRemotePattern() {
  if (!env.NEXT_PUBLIC_MEDIA_CDN_URL) return [];
  const url = new URL(env.NEXT_PUBLIC_MEDIA_CDN_URL);
  return [
    {
      protocol: url.protocol.replace(":", "") as "http" | "https",
      hostname: url.hostname,
      ...(url.port ? { port: url.port } : {}),
      // Keep the allow-list as narrow as the CDN path we actually publish under.
      pathname: `${url.pathname.replace(/\/$/, "")}/**`,
    },
  ];
}

const nextConfig: NextConfig = {
  output: isGithubPages ? "export" : "standalone",
  ...(isGithubPages ? { basePath: "/Marketing-Platform", trailingSlash: true } : {}),
  poweredByHeader: false,
  reactStrictMode: true,
  typedRoutes: true,

  // @aurevia/shared ships ESM + CJS but is a workspace package, so Next has to
  // compile it rather than treat it as a prebuilt node_modules dependency.
  transpilePackages: ["@aurevia/shared"],

  /*
   * Partial Prerendering and the nonce-based CSP are mutually exclusive: a nonce
   * only exists once a request arrives, while PPR serves a prerendered static
   * shell whose scripts were emitted at build time with no nonce. Security won
   * this trade-off (see src/config/security-headers.ts).
   */
  cacheComponents: false,
  partialPrefetching: false,

  images: {
    formats: ["image/avif", "image/webp"],
    unoptimized: isGithubPages,
    remotePatterns: mediaRemotePattern(),
  },

  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },

  async headers() {
    return [
      {
        source: "/:path*",
        // The nonce CSP comes from src/proxy.ts; these are the request-independent
        // headers. The static export has no proxy, so it carries its own CSP here.
        headers: isGithubPages ? staticExportSecurityHeaders : staticSecurityHeaders,
      },
    ];
  },
};

const withBundleAnalyzer = bundleAnalyzer({
  enabled: process.env.ANALYZE === "true",
  openAnalyzer: false,
});

/**
 * Sentry wraps the build to upload source maps, so a stack trace from the
 * minified bundle is readable. It is a no-op without SENTRY_AUTH_TOKEN, which
 * only the deploy workflow has, so local and CI builds are unaffected.
 */
export default withSentryConfig(withBundleAnalyzer(nextConfig), {
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  authToken: process.env.SENTRY_AUTH_TOKEN,

  // Upload maps, then delete them from the deployed output: they would
  // otherwise let anyone reconstruct the source from the public bundle.
  sourcemaps: { deleteSourcemapsAfterUpload: true },

  silent: !process.env.CI,
  telemetry: false,
});
