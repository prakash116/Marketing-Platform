/**
 * Cookie consent, kept deliberately small.
 *
 * The rule this encodes: **no analytics before an explicit opt-in.** The default
 * for an unknown visitor is "no", not "yes until they refuse", so a first-time
 * visitor is never tracked.
 *
 * Consent is stored per browser in localStorage, which is the right tool here:
 * it is a per-viewer preference, it must survive a reload, and it must never be
 * readable by the server.
 */

export const CONSENT_STORAGE_KEY = "aurevia.consent.analytics";

export type ConsentState = "granted" | "denied" | "unknown";

/** Never throws: localStorage is unavailable in private mode and during SSR. */
export function readConsent(): ConsentState {
  if (typeof window === "undefined") return "unknown";
  try {
    const stored = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    return stored === "granted" || stored === "denied" ? stored : "unknown";
  } catch {
    // Blocked storage is treated as "no consent recorded", so nothing is tracked.
    return "unknown";
  }
}

export function writeConsent(state: Exclude<ConsentState, "unknown">): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, state);
    window.dispatchEvent(new CustomEvent(CONSENT_CHANGED_EVENT, { detail: state }));
  } catch {
    // If it cannot be stored, it cannot be honoured later, so stay untracked.
  }
}

/** Lets the analytics provider react without prop-drilling through the tree. */
export const CONSENT_CHANGED_EVENT = "aurevia:consent-changed";

/** The only state that may start analytics. "unknown" must not. */
export function hasAnalyticsConsent(state: ConsentState = readConsent()): boolean {
  return state === "granted";
}
