/**
 * Business socials are stored as typed by the owner: a handle ("@spiceroute", "spiceroute")
 * or a full link. Turn them into safe outbound links and short display labels.
 */

export const SOCIAL_KEYS = ["instagram", "youtube", "facebook", "linkedin", "x"] as const;
export type SocialKey = (typeof SOCIAL_KEYS)[number];

const PROFILE_BASE: Record<SocialKey, string> = {
  instagram: "https://instagram.com/",
  youtube: "https://youtube.com/@",
  facebook: "https://facebook.com/",
  linkedin: "https://linkedin.com/company/",
  x: "https://x.com/",
};

const HANDLE = /^[A-Za-z0-9._-]{1,100}$/;

function httpUrl(value: string): URL | null {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url : null;
  } catch {
    return null;
  }
}

/** Outbound URL for a stored social value, or null when it is neither a handle nor a web link. */
export function socialHref(key: SocialKey, raw: string | null | undefined): string | null {
  const value = raw?.trim();
  if (!value) return null;
  const direct = httpUrl(value);
  if (direct) return direct.toString();
  // "instagram.com/spice" or "www.youtube.com/@spice": a link without the scheme.
  if (/^[\w.-]+\.[a-z]{2,}\//i.test(value)) return httpUrl(`https://${value}`)?.toString() ?? null;
  const handle = value.replace(/^@/, "");
  return HANDLE.test(handle) ? `${PROFILE_BASE[key]}${handle}` : null;
}

/** Short label: "@handle" for handles, host + path for links. */
export function socialLabel(raw: string): string {
  const value = raw.trim();
  const url = httpUrl(value) ?? httpUrl(`https://${value}`);
  if (url && (/^https?:\/\//i.test(value) || value.includes("/"))) {
    return `${url.host.replace(/^www\./, "")}${url.pathname.replace(/\/$/, "")}`;
  }
  return `@${value.replace(/^@/, "")}`;
}

/** "https://www.spice.in/" → "spice.in" for display. */
export function websiteLabel(website: string): string {
  const url = httpUrl(website);
  if (!url) return website;
  const path = url.pathname === "/" ? "" : url.pathname.replace(/\/$/, "");
  return `${url.host.replace(/^www\./, "")}${path}`;
}
