"use client";

import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { NavigationMenu } from "radix-ui";
import { useEffect, useRef, useState } from "react";

import { ThemeToggle } from "@/components/theme-toggle";
import { cn } from "@/lib/utils";
import type { SiteLink, SiteNavItem } from "@/types/site";

import { headerCopy as copy } from "./copy";
import { MegaMenu } from "./mega-menu";
import { asRoute, isActivePath } from "./nav-config";

const itemClass = cn(
  "group relative inline-flex h-9 cursor-pointer items-center gap-1 rounded-pill px-3.5 text-[14.5px] leading-5 font-medium whitespace-nowrap text-(--header-fg-muted) outline-none",
  "transition-[background-color,color,box-shadow] duration-150 hover:bg-card hover:text-(--header-fg) hover:shadow-sm focus-visible:ring-2 focus-visible:ring-ring",
  "data-[state=open]:bg-card data-[state=open]:text-foreground data-[state=open]:shadow-sm",
  // Current page: white pill + a small brand-gradient dot under the label.
  "data-active:bg-card data-active:text-(--header-fg) data-active:shadow-sm data-active:after:absolute data-active:after:bottom-0.5 data-active:after:left-1/2 data-active:after:size-1 data-active:after:-translate-x-1/2 data-active:after:rounded-full data-active:after:bg-linear-to-r data-active:after:from-accent-500 data-active:after:to-coral-500",
);

/*
 * Every Content is force-mounted so the menu links are in the server HTML
 * (crawlable). Closed panels are hidden with CSS. Because all panels stay
 * mounted, only the last one is Radix's "top" dismissable layer, so closed
 * panels ignore outside clicks/Esc and Esc is handled here for the open one.
 */
export interface DesktopNavProps {
  nav: SiteNavItem[];
  about: SiteLink;
  className?: string;
}

export function DesktopNav({ nav, about, className }: DesktopNavProps) {
  const pathname = usePathname();
  const [value, setValue] = useState("");
  const triggers = useRef(new Map<string, HTMLButtonElement>());

  useEffect(() => {
    if (!value) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setValue("");
      triggers.current.get(value)?.focus();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [value]);

  const closedGuards = (id: string) => {
    const guard = (event: Event) => {
      if (value !== id) event.preventDefault();
    };
    return { onPointerDownOutside: guard, onFocusOutside: guard, onEscapeKeyDown: guard };
  };

  return (
    <NavigationMenu.Root
      aria-label={copy.mainNav}
      value={value}
      onValueChange={setValue}
      className={cn("flex justify-center", className)}
    >
      <NavigationMenu.List className="flex items-center gap-0.5 rounded-pill border border-border/70 bg-muted/50 p-1 shadow-[inset_0_1px_0_rgb(255_255_255/0.6)] dark:shadow-[inset_0_1px_0_rgb(255_255_255/0.06)]">
        {nav.map((item) => {
          if (item.kind === "link") {
            const isAbout = item.href === about.href;
            return (
              <NavigationMenu.Item key={item.href} className={cn(isAbout && "hidden xl:block")}>
                <NavigationMenu.Link asChild active={isActivePath(pathname, item.href)}>
                  <Link
                    href={asRoute(item.href)}
                    prefetch={item.prefetch ? undefined : false}
                    className={itemClass}
                  >
                    {item.title}
                  </Link>
                </NavigationMenu.Link>
              </NavigationMenu.Item>
            );
          }

          const active = item.items.some((link) => isActivePath(pathname, link.href));
          const holdsAbout = item.holdsAbout === true;
          return (
            <NavigationMenu.Item key={item.id} value={item.id}>
              <NavigationMenu.Trigger
                ref={(node) => {
                  if (node) triggers.current.set(item.id, node);
                  else triggers.current.delete(item.id);
                }}
                data-active={active || undefined}
                className={itemClass}
              >
                {item.title}
                <ChevronDown
                  aria-hidden="true"
                  className="size-3.5 text-muted-foreground transition-transform duration-200 group-hover:text-foreground group-data-[state=open]:rotate-180 group-data-[state=open]:text-accent-600"
                />
              </NavigationMenu.Trigger>
              <NavigationMenu.Content
                forceMount
                {...closedGuards(item.id)}
                // Spans the 1280 container, 8px under the 72px header.
                className="fixed inset-x-0 top-20 z-40 mx-auto w-[min(1280px,calc(100vw-64px))] rounded-2xl border border-border bg-card shadow-lg data-[state=closed]:hidden data-[state=open]:animate-pop-in"
              >
                <MegaMenu
                  menu={item}
                  pathname={pathname}
                  // 1024–1279px: About and the theme toggle move into Resources.
                  collapsedItems={holdsAbout ? [about] : undefined}
                  collapsedFooter={
                    holdsAbout ? (
                      <ThemeToggle variant="ghost" className="[&_svg]:size-5" />
                    ) : undefined
                  }
                />
              </NavigationMenu.Content>
            </NavigationMenu.Item>
          );
        })}
      </NavigationMenu.List>
    </NavigationMenu.Root>
  );
}
