import {
  Bell,
  Bookmark,
  Briefcase,
  Building2,
  FileSignature,
  Handshake,
  Home,
  MessageCircle,
  ReceiptText,
  Search,
  Send,
  Settings,
  Star,
} from "lucide-react";

import { type NavItem } from "@/lib/nav";

/** Full menu for the sidebar (≥1024px), in the order the spec lists it. */
export const businessNavItems: NavItem[] = [
  { label: "Home", href: "/business", icon: Home },
  { label: "Find creators", href: "/business/creators", icon: Search },
  { label: "Shortlists", href: "/business/shortlists", icon: Bookmark },
  { label: "Jobs", href: "/business/jobs", icon: Briefcase, badge: "applications" },
  { label: "Offers", href: "/business/offers", icon: Send },
  { label: "Contracts", href: "/business/contracts", icon: FileSignature },
  {
    label: "Payments & invoices",
    href: "/business/payments",
    icon: ReceiptText,
    badge: "payments",
  },
  { label: "Messages", href: "/business/messages", icon: MessageCircle, badge: "messages" },
  { label: "Connections", href: "/business/connections", icon: Handshake },
  { label: "Reviews", href: "/business/reviews", icon: Star },
  { label: "Notifications", href: "/business/notifications", icon: Bell, badge: "notifications" },
  { label: "Business profile", href: "/business/profile", icon: Building2 },
  { label: "Settings", href: "/business/settings", icon: Settings },
];

const BOTTOM_HREFS = new Set<string>([
  "/business",
  "/business/creators",
  "/business/jobs",
  "/business/messages",
]);

/** Bottom nav (<1024px): Home, Find creators, Jobs, Messages + "More" for the rest. */
export const businessBottomNavItems: NavItem[] = businessNavItems
  .filter((item) => BOTTOM_HREFS.has(item.href))
  .map((item) => (item.href === "/business/creators" ? { ...item, label: "Creators" } : item));

export const businessMoreNavItems: NavItem[] = businessNavItems.filter(
  (item) => !BOTTOM_HREFS.has(item.href),
);
