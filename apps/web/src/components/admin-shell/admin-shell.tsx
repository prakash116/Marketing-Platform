"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { AdminShellSkeleton } from "@/components/skeletons/shell-skeleton";
import { useSession } from "@/hooks/use-session";
import { roleHomePath } from "@/lib/auth/role-routes";

import { AdminHeader } from "./header";

import type { ReactNode } from "react";

/** Minimal shell for the admin side — header + top nav only, same client-side
 *  defence in depth behind `proxy.ts` as the other shells. */
export function AdminShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { hydrated, user, isAuthenticated } = useSession();

  useEffect(() => {
    if (!hydrated) return;
    if (!isAuthenticated) {
      router.replace("/login");
      return;
    }
    if (user?.activeRole !== "ADMIN") {
      router.replace(roleHomePath(user?.activeRole));
    }
  }, [hydrated, isAuthenticated, user, router]);

  if (!hydrated || !isAuthenticated || user?.activeRole !== "ADMIN") {
    return <AdminShellSkeleton />;
  }

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <AdminHeader />
      <main className="flex-1 px-4 py-5 lg:px-8 lg:py-8">{children}</main>
    </div>
  );
}
