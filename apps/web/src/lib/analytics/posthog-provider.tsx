"use client";

import { useEffect, useSyncExternalStore } from "react";

import { env, isAnalyticsEnabled } from "@/config/env";

import { CONSENT_CHANGED_EVENT, hasAnalyticsConsent, readConsent } from "./consent";

import type { ConsentState } from "./consent";
import type { PostHog } from "posthog-js";

/**
 * PostHog, started only when BOTH are true:
 *   1. NEXT_PUBLIC_POSTHOG_KEY is configured, and
 *   2. the visitor has explicitly granted analytics consent.
 *
 * `posthog-js` is **imported dynamically**, inside the consent branch. A static
 * import would ship ~200 KB of analytics SDK to every visitor including those
 * who never consent, and it would sit in the first-load bundle of a marketing
 * page. This way the code is fetched only once someone opts in, so a visitor
 * who declines downloads nothing and the home page stays within its budget
 * (see scripts/check-bundle-budget.mjs).
 */

/** Resolved instance, kept so repeated effects do not re-import or re-init. */
let client: PostHog | null = null;

/** Consent lives in localStorage, which is an external store, not React state. */
function subscribe(onChange: () => void): () => void {
  window.addEventListener(CONSENT_CHANGED_EVENT, onChange);
  // `storage` fires when another tab changes consent, so all tabs agree.
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CONSENT_CHANGED_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

/**
 * On the server there is no localStorage, so the snapshot is "unknown" — which
 * is not consent. The client then re-reads it, and because "unknown" and
 * "denied" both mean "do not track", no tracking can happen in the gap.
 */
const serverSnapshot = (): ConsentState => "unknown";

async function startAnalytics(key: string): Promise<void> {
  const { default: posthog } = await import("posthog-js");
  client = posthog;

  if (!posthog.__loaded) {
    posthog.init(key, {
      api_host: env.NEXT_PUBLIC_POSTHOG_HOST,
      // Consent is ours to manage; PostHog must not assume opt-in.
      opt_out_capturing_by_default: true,
      // The App Router changes the URL without a page load, so pageviews are
      // sent explicitly rather than guessed by the SDK.
      capture_pageview: false,
      capture_pageleave: true,
      // Do not record form values or text: these pages carry phone numbers
      // and one-time codes.
      autocapture: false,
      disable_session_recording: true,
      mask_all_text: true,
      mask_all_element_attributes: true,
      persistence: "localStorage+cookie",
    });
  }

  posthog.opt_in_capturing();
}

export function AnalyticsProvider({ children }: { children: React.ReactNode }) {
  const consent = useSyncExternalStore(subscribe, readConsent, serverSnapshot);

  useEffect(() => {
    const key = env.NEXT_PUBLIC_POSTHOG_KEY;
    if (!isAnalyticsEnabled || !key) return;

    if (!hasAnalyticsConsent(consent)) {
      // Covers consent granted earlier in the session and now withdrawn: stop
      // sending and drop the stored identifier.
      if (client?.__loaded) {
        client.opt_out_capturing();
        client.reset();
      }
      return;
    }

    void startAnalytics(key).catch(() => {
      // Analytics failing to load must never break the page.
    });
  }, [consent]);

  return <>{children}</>;
}

/** Safe to call anywhere: a no-op until consent is granted and the SDK loaded. */
export function captureEvent(event: string, properties?: Record<string, unknown>): void {
  if (!isAnalyticsEnabled || !client?.__loaded || !hasAnalyticsConsent()) return;
  client.capture(event, properties);
}
