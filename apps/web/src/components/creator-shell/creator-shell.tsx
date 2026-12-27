"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { AppShellSkeleton } from "@/components/skeletons/shell-skeleton";
import { useSession } from "@/hooks/use-session";
import { roleHomePath } from "@/lib/auth/role-routes";

import { CreatorBottomNav } from "./bottom-nav";
import { CreatorHeader } from "./header";
import { creatorNavItems } from "./nav-config";
import { CreatorSidebar } from "./sidebar";

import type { ReactNode } from "react";

/**
 * Client-side defence in depth behind `proxy.ts`'s cookie-based redirect
 * (see that file's doc comment): if the in-memory session turns out not to
 * be a CREATOR after all — a stale role cookie, or a session that expired
 * while the tab was open — this sends them to where they actually belong
 * instead of rendering creator-only data for the wrong account.
 */
export function CreatorShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { hydrated, user, isAuthenticated } = useSession();

  useEffect(() => {
    if (!hydrated) return;
    if (!isAuthenticated) {
      router.replace("/login");
      return;
    }
    if (user?.activeRole !== "CREATOR") {
      router.replace(roleHomePath(user?.activeRole));
    }
  }, [hydrated, isAuthenticated, user, router]);

  if (!hydrated || !isAuthenticated || user?.activeRole !== "CREATOR") {
    return <AppShellSkeleton navItems={creatorNavItems.length} />;
  }

  return (
    <div className="flex min-h-dvh bg-background">
      <CreatorSidebar />
      <div className="flex min-h-dvh min-w-0 flex-1 flex-col pb-16 lg:pb-0">
        <CreatorHeader />
        <main className="flex-1 px-4 py-5 lg:px-8 lg:py-8">{children}</main>
      </div>
      <CreatorBottomNav />
    </div>
  );
}
