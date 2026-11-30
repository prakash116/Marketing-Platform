import { Briefcase, Home, MessageCircle, User, Wallet, type LucideIcon } from "lucide-react";

import type { Route } from "next";

export interface CreatorNavItem {
  label: string;
  href: Route;
  icon: LucideIcon;
}

/**
 * Same 5 items in the sidebar (≥1024px) and the bottom nav (<1024px) — see
 * `docs/creator-dashboard-audit.md` section C. Kept to 5 so the bottom nav
 * never needs a "More" overflow item.
 */
export const creatorNavItems: CreatorNavItem[] = [
  { label: "Home", href: "/creator", icon: Home },
  { label: "Jobs", href: "/creator/jobs", icon: Briefcase },
  { label: "Messages", href: "/creator/messages", icon: MessageCircle },
  { label: "Earnings", href: "/creator/earnings", icon: Wallet },
  { label: "Profile", href: "/creator/profile", icon: User },
];
