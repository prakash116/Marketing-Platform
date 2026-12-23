"use client";

import { ArrowRight, ChevronDown, ChevronRight, Menu, MessageCircle, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Accordion } from "radix-ui";
import { useState } from "react";

import { Logo } from "@/components/brand/logo";
import { DynamicIcon } from "@/components/icons/dynamic-icon";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Sheet, SheetClose, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import type { SiteLink, SiteNavItem } from "@/types/site";

import { AuthSwitch } from "./auth-switch";
import { headerCopy as copy } from "./copy";
import { toneFor } from "./mega-menu";
import { asRoute, authLinks, isActivePath } from "./nav-config";

/** Full-screen navigation sheet for viewports below 1024px. */
export interface MobileMenuProps {
  nav: SiteNavItem[];
  whatsappUrl: string;
}

const rowClass =
  "flex min-h-13 w-full items-center justify-between gap-3 rounded-2xl px-4 text-left text-[16px] font-semibold text-foreground outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring";

export function MobileMenu({ nav, whatsappUrl }: MobileMenuProps) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [lastPathname, setLastPathname] = useState(pathname);

  // Close on route change (adjusting state during render, no effect needed).
  if (pathname !== lastPathname) {
    setLastPathname(pathname);
    setOpen(false);
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="size-11 rounded-full text-(--header-fg-muted) hover:bg-(--header-hover-bg) hover:text-(--header-fg) [&_svg]:size-5"
          aria-label={copy.openMenu}
        >
          <Menu aria-hidden="true" />
        </Button>
      </SheetTrigger>
      <SheetContent title={copy.menuTitle} className="w-full bg-background">
        <div className="relative flex h-16 shrink-0 items-center justify-between border-b border-border px-4">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-px bg-linear-to-r from-accent-500 via-violet-500 to-coral-500"
          />
          <Logo size={32} />
          <SheetClose asChild>
            <Button
              variant="ghost"
              size="icon"
              className="size-11 rounded-full border border-border [&_svg]:size-5"
              aria-label={copy.closeMenu}
            >
              <X aria-hidden="true" />
            </Button>
          </SheetClose>
        </div>

        <nav
          aria-label={copy.mainNav}
          className="scrollbar-none flex-1 overflow-y-auto overscroll-contain px-3 py-3"
        >
          <Accordion.Root type="multiple" className="flex flex-col gap-1">
            {nav.map((item, index) => {
              const delay = { animationDelay: `${index * 45}ms` };
              if (item.kind === "link") {
                const active = isActivePath(pathname, item.href);
                return (
                  <Link
                    key={item.href}
                    href={asRoute(item.href)}
                    prefetch={item.prefetch ? undefined : false}
                    aria-current={active ? "page" : undefined}
                    style={delay}
                    className={cn(
                      rowClass,
                      "motion-safe:animate-fade-up",
                      active &&
                        "bg-accent-50 text-accent-800 dark:bg-white/10 dark:text-accent-200",
                    )}
                  >
                    {item.title}
                    <ArrowRight
                      aria-hidden="true"
                      className={cn("size-4 text-muted-foreground", active && "text-accent-600")}
                    />
                  </Link>
                );
              }

              const activeInside = item.items.some((link) => isActivePath(pathname, link.href));
              return (
                <Accordion.Item
                  key={item.id}
                  value={item.id}
                  style={delay}
                  className="rounded-2xl data-[state=open]:bg-muted/60 motion-safe:animate-fade-up"
                >
                  <Accordion.Header>
                    <Accordion.Trigger
                      className={cn(
                        "group cursor-pointer",
                        rowClass,
                        activeInside && "text-accent-800 dark:text-accent-200",
                      )}
                    >
                      <span className="flex items-center gap-2.5">
                        {item.title}
                        {activeInside ? (
                          <span
                            aria-hidden="true"
                            className="size-1.5 rounded-full bg-linear-to-r from-accent-500 to-coral-500"
                          />
                        ) : null}
                      </span>
                      {item.id === "features" ? (
                        <ChevronDown
                          aria-hidden="true"
                          className="size-4 text-muted-foreground transition-transform duration-200 ease-expo group-data-[state=open]:rotate-180"
                        />
                      ) : (
                        <ChevronRight
                          aria-hidden="true"
                          className="size-4 text-muted-foreground transition-transform duration-200 ease-expo group-data-[state=open]:rotate-90"
                        />
                      )}
                    </Accordion.Trigger>
                  </Accordion.Header>
                  <Accordion.Content className="px-2 pb-2 data-[state=open]:animate-pop-in">
                    <MobileLinkList items={item.items} pathname={pathname} />
                  </Accordion.Content>
                </Accordion.Item>
              );
            })}
          </Accordion.Root>
        </nav>

        <div className="shrink-0 space-y-3 border-t border-border bg-card px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <div className="flex items-center justify-between">
            <ThemeToggle
              variant="ghost"
              className="-ml-1 size-11 rounded-full border border-border [&_svg]:size-5"
            />
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-pill border border-success/40 bg-card px-3.5 text-[13px] font-semibold text-success transition-colors hover:bg-success/10"
            >
              <MessageCircle className="size-4" aria-hidden="true" />
              {copy.whatsapp}
            </a>
          </div>
          <AuthSwitch variant="button">
            <div className="grid grid-cols-2 gap-2">
              <Button variant="secondary" className="h-12 rounded-pill" asChild>
                <Link href={authLinks.login} prefetch={false}>
                  {copy.login}
                </Link>
              </Button>
              <Link
                href={authLinks.signup}
                className="inline-flex h-12 items-center justify-center gap-1.5 rounded-pill bg-linear-to-r from-accent-500 via-violet-500 to-coral-500 text-[15px] font-semibold text-white shadow-[0_12px_24px_-12px_rgb(124_58_237/0.8)] transition-transform hover:-translate-y-px focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none"
              >
                {copy.startFree}
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </div>
            <p className="text-center text-[12px] leading-4 text-muted-foreground">
              {copy.mobileNote}
            </p>
          </AuthSwitch>
        </div>
      </SheetContent>
    </Sheet>
  );
}

function MobileLinkList({ items, pathname }: { items: SiteLink[]; pathname: string }) {
  return (
    <ul className="flex flex-col gap-0.5 rounded-xl bg-card p-1.5 ring-1 ring-border/70">
      {items.map((link, index) => {
        const active = isActivePath(pathname, link.href);
        return (
          <li key={link.href}>
            <Link
              href={asRoute(link.href)}
              prefetch={false}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-h-12 items-center gap-3 rounded-lg px-2 text-[14.5px] font-medium text-text-secondary transition-colors hover:bg-muted hover:text-foreground",
                active && "bg-accent-50 text-accent-800 dark:bg-white/10 dark:text-accent-200",
              )}
            >
              <span
                className={cn(
                  "flex size-9 shrink-0 items-center justify-center rounded-lg ring-1",
                  toneFor(index),
                )}
              >
                <DynamicIcon name={link.icon} className="size-4" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block">{link.title}</span>
                {link.description ? (
                  <span className="block truncate text-[12px] leading-4 text-muted-foreground">
                    {link.description}
                  </span>
                ) : null}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
