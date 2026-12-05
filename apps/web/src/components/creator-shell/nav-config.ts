import {
  Bell,
  LayoutPanelLeft,
  Briefcase,
  ClipboardList,
  Home,
  MessageCircle,
  Settings,
  ShieldCheck,
  User,
  Wallet,
  type LucideIcon,
} from "lucide-react";

import type { Route } from "next";

export interface CreatorNavItem {
  label: string;
  href: Route;
  icon: LucideIcon;
}

/** Full list for the sidebar (≥1024px). */
export const creatorNavItems: CreatorNavItem[] = [
  { label: "Home", href: "/creator", icon: Home },
  { label: "My work", href: "/creator/work", icon: ClipboardList },
  { label: "Jobs", href: "/creator/jobs", icon: Briefcase },
  { label: "Messages", href: "/creator/messages", icon: MessageCircle },
  { label: "Earnings", href: "/creator/earnings", icon: Wallet },
  { label: "Notifications", href: "/creator/notifications", icon: Bell },
  { label: "Profile", href: "/creator/profile", icon: User },
  { label: "Portfolio", href: "/creator/portfolio", icon: LayoutPanelLeft },
  { label: "Verification", href: "/creator/verification", icon: ShieldCheck },
  { label: "Settings", href: "/creator/settings", icon: Settings },
];

/** The bottom nav (<1024px) keeps 5 items; the rest stay in the avatar menu. */
export const creatorBottomNavItems: CreatorNavItem[] = [
  { label: "Home", href: "/creator", icon: Home },
  { label: "Work", href: "/creator/work", icon: ClipboardList },
  { label: "Messages", href: "/creator/messages", icon: MessageCircle },
  { label: "Earnings", href: "/creator/earnings", icon: Wallet },
  { label: "Profile", href: "/creator/profile", icon: User },
];

/** Home (`/creator`) is active only on an exact match; every other item by prefix. */
export function isNavActive(pathname: string, href: string): boolean {
  if (href === "/creator") return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}
