"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";

import { AppBottomNav } from "@/components/app-shell/bottom-nav";
import { AppSidebar } from "@/components/app-shell/sidebar";
import { AppShellSkeleton } from "@/components/skeletons/shell-skeleton";
import { useSession } from "@/hooks/use-session";
import { useBusinessBadges } from "@/lib/api/business";
import { roleHomePath } from "@/lib/auth/role-routes";
import { useLiveCounters } from "@/lib/realtime/use-live-counters";

import { businessShellCopy } from "./copy";
import { BusinessHeader } from "./header";
import { businessBottomNavItems, businessMoreNavItems, businessNavItems } from "./nav-config";
import { OnboardingBanner } from "./onboarding-banner";

import type { ReactNode } from "react";

/** Sidebar + header + live badges; rendered only once the session is a BUSINESS one. */
function BusinessFrame({ children }: { children: ReactNode }) {
  useLiveCounters();
  const badges = useBusinessBadges();

  return (
    <div className="flex min-h-dvh bg-background">
      <AppSidebar items={businessNavItems} homeHref="/business" badges={badges} />
      <div className="flex min-h-dvh min-w-0 flex-1 flex-col pb-16 lg:pb-0">
        <BusinessHeader />
        <OnboardingBanner />
        <main className="flex-1 px-4 py-5 lg:px-8 lg:py-8">{children}</main>
      </div>
      <AppBottomNav
        items={businessBottomNavItems}
        moreItems={businessMoreNavItems}
        badges={badges}
        moreLabel={businessShellCopy.more}
      />
    </div>
  );
}

export const RESTORE_PATH = "/business/restore";

/** Same client-side defence in depth behind `proxy.ts` as `components/creator-shell/creator-shell.tsx`:
 *  a session that is not (or no longer) BUSINESS is sent to its own home. A soft-deleted
 *  business only gets the restore screen (no sidebar: every other page would 404). */
export function BusinessShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { hydrated, user, isAuthenticated } = useSession();
  const deleted = Boolean(user?.profiles.business?.deletedAt);
  const onRestore = pathname === RESTORE_PATH;

  useEffect(() => {
    if (!hydrated) return;
    if (!isAuthenticated) {
      router.replace("/login");
      return;
    }
    if (user?.activeRole !== "BUSINESS") {
      router.replace(roleHomePath(user?.activeRole));
      return;
    }
    if (deleted && !onRestore) router.replace(RESTORE_PATH);
    else if (!deleted && onRestore) router.replace("/business");
  }, [hydrated, isAuthenticated, user, router, deleted, onRestore]);

  if (!hydrated || !isAuthenticated || user?.activeRole !== "BUSINESS" || deleted !== onRestore) {
    return <AppShellSkeleton navItems={businessNavItems.length} />;
  }

  if (onRestore) return <div className="min-h-dvh bg-background">{children}</div>;
  return <BusinessFrame>{children}</BusinessFrame>;
}
