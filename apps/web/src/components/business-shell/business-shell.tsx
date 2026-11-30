"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { useSession } from "@/hooks/use-session";
import { roleHomePath } from "@/lib/auth/role-routes";

import { BusinessHeader } from "./header";

import type { ReactNode } from "react";

/** Minimal shell for the business side — header only, no sidebar/bottom-nav
 *  (the spec keeps the business side intentionally light; see
 *  `docs/creator-dashboard-audit.md` section I). Same client-side defence in
 *  depth behind `proxy.ts` as `components/creator-shell/creator-shell.tsx`. */
export function BusinessShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { hydrated, user, isAuthenticated } = useSession();

  useEffect(() => {
    if (!hydrated) return;
    if (!isAuthenticated) {
      router.replace("/login");
      return;
    }
    if (user?.activeRole !== "BUSINESS") {
      router.replace(roleHomePath(user?.activeRole));
    }
  }, [hydrated, isAuthenticated, user, router]);

  if (!hydrated || !isAuthenticated || user?.activeRole !== "BUSINESS") {
    return <div className="min-h-dvh bg-background" aria-hidden="true" />;
  }

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <BusinessHeader />
      <main className="flex-1 px-4 py-5 lg:px-8 lg:py-8">{children}</main>
    </div>
  );
}
