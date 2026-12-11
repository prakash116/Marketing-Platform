"use client";

import { ChevronsLeft, ChevronsRight } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { Logo } from "@/components/brand/logo";
import { badgeLabel, isNavActive, type NavBadges, type NavItem } from "@/lib/nav";
import { cn } from "@/lib/utils";
import { useUiStore } from "@/stores/ui-store";

import { appShellCopy } from "./copy";

import type { Route } from "next";

/** Desktop only (≥1024px). Collapses to an icon rail; state is shared across shells via `ui-store`. */
export function AppSidebar({
  items,
  homeHref,
  badges,
}: {
  items: NavItem[];
  homeHref: Route;
  badges?: NavBadges;
}) {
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
        <Logo size={28} href={homeHref} withWordmark={!collapsed} />
      </div>

      <nav className="flex flex-1 flex-col gap-1 overflow-y-auto px-3">
        {items.map((item) => {
          const active = isNavActive(pathname, item.href);
          const Icon = item.icon;
          const badge = item.badge ? badgeLabel(badges?.[item.badge]) : null;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              aria-label={badge ? appShellCopy.newCount(item.label, badge) : undefined}
              className={cn(
                "relative flex h-10 shrink-0 items-center gap-3 rounded-lg px-3 text-[14px] font-medium text-sidebar-foreground/70",
                "transition-colors duration-150 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                active && "bg-sidebar-primary font-semibold text-sidebar-primary-foreground",
                collapsed && "justify-center px-0",
              )}
            >
              <Icon className="size-[18px] shrink-0" aria-hidden="true" />
              {collapsed ? null : <span className="flex-1 truncate">{item.label}</span>}
              {badge ? (
                <span
                  aria-hidden="true"
                  className={cn(
                    "flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1.5 text-[11px] leading-none font-semibold text-white",
                    collapsed && "absolute top-0.5 right-1 h-4 min-w-4 px-1 text-[10px]",
                  )}
                >
                  {badge}
                </span>
              ) : null}
            </Link>
          );
        })}
      </nav>

      <button
        type="button"
        onClick={toggleSidebar}
        aria-label={collapsed ? appShellCopy.expandSidebar : appShellCopy.collapseSidebar}
        className={cn(
          "mx-3 mt-2 mb-4 flex h-9 items-center gap-2 rounded-lg px-3 text-[13px] font-medium text-sidebar-foreground/60",
          "cursor-pointer transition-colors duration-150 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
          collapsed && "justify-center px-0",
        )}
      >
        {collapsed ? (
          <ChevronsRight className="size-4" aria-hidden="true" />
        ) : (
          <>
            <ChevronsLeft className="size-4" aria-hidden="true" />
            {appShellCopy.collapse}
          </>
        )}
      </button>
    </aside>
  );
}
