/**
 * Browser error reporting.
 *
 * `@sentry/nextjs` is imported **dynamically**, for two reasons:
 *
 *  1. The brief's rule is "enabled only when NEXT_PUBLIC_SENTRY_DSN is set". A
 *     static import ships the SDK to every visitor whether or not a DSN exists,
 *     so "disabled" would still cost the download. Measured: the Sentry browser
 *     chunk is ~404 KB raw, which is 75% of this app's entire first-load JS.
 *  2. A dynamic import is never part of the first-load bundle, so the home page
 *     stays inside its budget (scripts/check-bundle-budget.mjs).
 *
 * The cost of this trade: initialisation happens a few milliseconds later than a
 * static import, so an error thrown in that window is not captured. For a
 * marketing and onboarding surface that is the right side of the trade; if this
 * app ever needs first-paint error fidelity more than it needs the bytes, make
 * the import static and raise the bundle budget in the same commit.
 *
 * `process.env.NEXT_PUBLIC_SENTRY_DSN` is read literally rather than through
 * `@/config/env` so Next.js can inline it at build time and drop this branch
 * entirely when it is unset.
 */

// A type-only namespace import: erased at compile time, so it does not pull the
// SDK into the bundle, while still typing the dynamically imported module.
import type * as SentryNamespace from "@sentry/nextjs";

type SentryModule = typeof SentryNamespace;

let sentry: SentryModule | null = null;

const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;
const environment = process.env.NEXT_PUBLIC_APP_ENV ?? "development";

if (dsn) {
  void import("@sentry/nextjs")
    .then((module) => {
      sentry = module;
      module.init({
        dsn,
        environment,

        // Send events through our own origin instead of sentry.io, so an ad
        // blocker cannot silently stop error reporting. Same-origin, so the CSP
        // connect-src needs no extra entry; the server answers it via
        // serveTunnelIntegration() in instrumentation.ts.
        tunnel: true,

        // Sample rather than send everything: traces are the expensive part.
        tracesSampleRate: environment === "production" ? 0.1 : 1.0,

        // Session Replay is off. It records the DOM of pages that contain phone
        // numbers and OTP fields, so enabling it needs a privacy review first.
        replaysSessionSampleRate: 0,
        replaysOnErrorSampleRate: 0,

        beforeSend(event) {
          // v11 does not attach cookies, headers or bodies by default. This is
          // the guarantee rather than the default.
          if (event.request) {
            delete event.request.cookies;
            delete event.request.headers;
            delete event.request.data;
          }
          return event;
        },

        // Noise that is not actionable: extensions, cancelled navigations.
        ignoreErrors: [
          "ResizeObserver loop limit exceeded",
          "ResizeObserver loop completed with undelivered notifications",
          "AbortError",
          /^chrome-extension:\/\//,
          /^moz-extension:\/\//,
        ],
      });
    })
    .catch(() => {
      // Error reporting failing to load must never break the page.
    });
}

/**
 * Next.js calls this on every client-side navigation and needs it to exist
 * synchronously, so it forwards to the SDK once loaded and is a no-op until then.
 */
export function onRouterTransitionStart(
  ...args: Parameters<SentryModule["captureRouterTransitionStart"]>
): void {
  sentry?.captureRouterTransitionStart(...args);
}
