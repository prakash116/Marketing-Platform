import type { LucideIcon } from "lucide-react";
import type { Route } from "next";

/** Keys of the live counters a nav item can show (see `useBusinessBadges`). */
export type NavBadgeKey = "messages" | "notifications" | "applications" | "payments";

export type NavBadges = Partial<Record<NavBadgeKey, number>>;

export interface NavItem {
  label: string;
  href: Route;
  icon: LucideIcon;
  badge?: NavBadgeKey;
}

/**
 * A section root (`/creator`, `/business`) is active only on an exact match, so Home is not
 * lit up on every page; every other item matches its own path and anything below it.
 */
export function isNavActive(pathname: string, href: string): boolean {
  const isSectionRoot = href.split("/").filter(Boolean).length === 1;
  if (isSectionRoot) return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Badge text: hidden at 0, capped at 9+. */
export function badgeLabel(count: number | undefined): string | null {
  if (!count || count < 0) return null;
  return count > 9 ? "9+" : String(count);
}
