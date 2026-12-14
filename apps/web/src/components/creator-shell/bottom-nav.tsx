"use client";

import { AppBottomNav } from "@/components/app-shell/bottom-nav";

import { creatorBottomNavItems } from "./nav-config";

/** Mobile/tablet only (<1024px — see `app/creator/layout.tsx`'s breakpoint). */
export function CreatorBottomNav() {
  return <AppBottomNav items={creatorBottomNavItems} />;
}
