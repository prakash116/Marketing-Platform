"use client";

import { Menu } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

import { Sheet, SheetContent } from "@/components/ui/sheet";
import { badgeLabel, isNavActive, type NavBadges, type NavItem } from "@/lib/nav";
import { cn } from "@/lib/utils";

import { appShellCopy } from "./copy";

function CountDot({ count }: { count: string | null }) {
  if (!count) return null;
  return (
    <span
      aria-hidden="true"
      className="absolute -top-1 left-1/2 ml-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] leading-none font-semibold text-white"
    >
      {count}
    </span>
  );
}

const itemClass =
  "flex flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-muted-foreground";

/**
 * Mobile/tablet only (<1024px). With `moreItems`, the last slot opens a sheet listing them;
 * it lights up when the current page is one of those items.
 */
export function AppBottomNav({
  items,
  moreItems,
  badges,
  moreLabel = appShellCopy.more,
}: {
  items: NavItem[];
  moreItems?: NavItem[];
  badges?: NavBadges;
  moreLabel?: string;
}) {
  const pathname = usePathname();
  const [moreOpen, setMoreOpen] = useState(false);
  const moreActive = moreItems?.some((item) => isNavActive(pathname, item.href)) ?? false;
  const moreCount = moreItems?.reduce(
    (sum, item) => sum + (item.badge ? (badges?.[item.badge] ?? 0) : 0),
    0,
  );

  return (
    <>
      <nav
        aria-label={appShellCopy.primaryNav}
        className="fixed inset-x-0 bottom-0 z-30 flex h-16 border-t border-border bg-card pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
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
              className={cn(itemClass, active && "text-primary")}
            >
              <span className="relative">
                <Icon className="size-5.5" aria-hidden="true" />
                <CountDot count={badge} />
              </span>
              {item.label}
            </Link>
          );
        })}
        {moreItems?.length ? (
          <button
            type="button"
            onClick={() => setMoreOpen(true)}
            aria-haspopup="dialog"
            aria-expanded={moreOpen}
            className={cn(itemClass, "cursor-pointer", moreActive && "text-primary")}
          >
            <span className="relative">
              <Menu className="size-5.5" aria-hidden="true" />
              <CountDot count={badgeLabel(moreCount)} />
            </span>
            {moreLabel}
          </button>
        ) : null}
      </nav>

      {moreItems?.length ? (
        <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
          <SheetContent side="right" title={moreLabel} className="w-72 max-w-[85vw] p-3 pt-5">
            <nav aria-label={moreLabel} className="flex flex-col gap-1 overflow-y-auto">
              {moreItems.map((item) => {
                const active = isNavActive(pathname, item.href);
                const Icon = item.icon;
                const badge = item.badge ? badgeLabel(badges?.[item.badge]) : null;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMoreOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex h-11 items-center gap-3 rounded-lg px-3 text-[15px] font-medium text-foreground/80 hover:bg-muted",
                      active && "bg-muted font-semibold text-primary",
                    )}
                  >
                    <Icon className="size-5 shrink-0" aria-hidden="true" />
                    <span className="flex-1">{item.label}</span>
                    {badge ? (
                      <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1.5 text-[11px] font-semibold text-white">
                        {badge}
                      </span>
                    ) : null}
                  </Link>
                );
              })}
            </nav>
          </SheetContent>
        </Sheet>
      ) : null}
    </>
  );
}
