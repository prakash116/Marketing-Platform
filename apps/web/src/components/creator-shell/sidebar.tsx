"use client";

import { AppSidebar } from "@/components/app-shell/sidebar";

import { creatorNavItems } from "./nav-config";

/** Desktop only (≥1024px — see `app/creator/layout.tsx`). */
export function CreatorSidebar() {
  return <AppSidebar items={creatorNavItems} homeHref="/creator" />;
}
