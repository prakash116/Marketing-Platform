/**
 * Safe handling of links that come from user content.
 *
 * Two separate risks:
 * - `javascript:` / `data:` URLs turn a link into script execution, so only
 *   http(s) is allowed through.
 * - a cross-origin `target="_blank"` without `rel="noopener"` hands the opened
 *   page a `window.opener` reference to ours.
 */

const SAFE_PROTOCOLS = new Set(["http:", "https:"]);

/** `null` when the URL is not a plain http(s) link and must not be rendered. */
export function safeExternalHref(href: string): string | null {
  let url: URL;
  try {
    url = new URL(href);
  } catch {
    // Relative URLs cannot carry a dangerous protocol, so they are fine as-is.
    return href.startsWith("/") && !href.startsWith("//") ? href : null;
  }
  return SAFE_PROTOCOLS.has(url.protocol) ? url.toString() : null;
}

/**
 * `nofollow` is included because these links are user-submitted: we do not vouch
 * for them to search engines.
 */
export const EXTERNAL_LINK_REL = "noopener noreferrer nofollow";

export interface ExternalLinkAttrs {
  href: string;
  rel: string;
  target: "_blank";
}

/** `null` when the href is unsafe, so a caller cannot forget to check. */
export function externalLinkAttrs(href: string): ExternalLinkAttrs | null {
  const safe = safeExternalHref(href);
  if (!safe) return null;
  return { href: safe, rel: EXTERNAL_LINK_REL, target: "_blank" };
}
