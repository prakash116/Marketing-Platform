"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

import { creatorNavItems } from "./nav-config";

/** Mobile/tablet only (<1024px — see `app/creator/layout.tsx`'s breakpoint). */
export function CreatorBottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Primary"
      className="fixed inset-x-0 bottom-0 z-30 flex h-16 border-t border-border bg-card pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      {creatorNavItems.map((item) => {
        const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-muted-foreground",
              active && "text-primary",
            )}
          >
            <Icon className="size-5.5" aria-hidden="true" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
