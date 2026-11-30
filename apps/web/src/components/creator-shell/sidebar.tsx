"use client";

import { ChevronsLeft, ChevronsRight } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { Logo } from "@/components/brand/logo";
import { cn } from "@/lib/utils";
import { useUiStore } from "@/stores/ui-store";

import { creatorNavItems } from "./nav-config";

/** Desktop only (≥1024px — see `app/creator/layout.tsx`). Collapses to an
 *  icon rail; state is shared with the business/admin shells via `ui-store`. */
export function CreatorSidebar() {
  const pathname = usePathname();
  const collapsed = useUiStore((state) => state.sidebarCollapsed);
  const toggleSidebar = useUiStore((state) => state.toggleSidebar);

  return (
    <aside
      className={cn(
        "sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-sidebar-border bg-sidebar lg:flex",
        collapsed ? "w-18" : "w-64",
      )}
    >
      <div className={cn("flex h-16 items-center px-4", collapsed && "justify-center px-0")}>
        <Logo size={28} href="/creator" withWordmark={!collapsed} />
      </div>

      <nav className="flex flex-1 flex-col gap-1 px-3">
        {creatorNavItems.map((item) => {
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex h-10 items-center gap-3 rounded-lg px-3 text-[14px] font-medium text-sidebar-foreground/70",
                "transition-colors duration-150 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                active && "bg-sidebar-primary font-semibold text-sidebar-primary-foreground",
                collapsed && "justify-center px-0",
              )}
            >
              <Icon className="size-[18px] shrink-0" aria-hidden="true" />
              {collapsed ? null : item.label}
            </Link>
          );
        })}
      </nav>

      <button
        type="button"
        onClick={toggleSidebar}
        aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        className={cn(
          "mx-3 mb-4 flex h-9 items-center gap-2 rounded-lg px-3 text-[13px] font-medium text-sidebar-foreground/60",
          "cursor-pointer transition-colors duration-150 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
          collapsed && "justify-center px-0",
        )}
      >
        {collapsed ? (
          <ChevronsRight className="size-4" aria-hidden="true" />
        ) : (
          <>
            <ChevronsLeft className="size-4" aria-hidden="true" />
            Collapse
          </>
        )}
      </button>
    </aside>
  );
}
