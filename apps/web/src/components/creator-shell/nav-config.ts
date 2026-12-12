import {
  Bell,
  Briefcase,
  ClipboardList,
  Handshake,
  Home,
  LayoutPanelLeft,
  MessageCircle,
  Settings,
  ShieldCheck,
  Star,
  User,
  Wallet,
} from "lucide-react";

import { type NavItem } from "@/lib/nav";

export { isNavActive } from "@/lib/nav";
export type CreatorNavItem = NavItem;

/** Full list for the sidebar (≥1024px). */
export const creatorNavItems: CreatorNavItem[] = [
  { label: "Home", href: "/creator", icon: Home },
  { label: "My work", href: "/creator/work", icon: ClipboardList },
  { label: "Jobs", href: "/creator/jobs", icon: Briefcase },
  { label: "Messages", href: "/creator/messages", icon: MessageCircle },
  { label: "Connections", href: "/creator/connections", icon: Handshake },
  { label: "Earnings", href: "/creator/earnings", icon: Wallet },
  { label: "Reviews", href: "/creator/reviews", icon: Star },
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
