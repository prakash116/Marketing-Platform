import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { Logo } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { getSiteHeader } from "@/lib/api/site";

import { AuthSwitch } from "./auth-switch";
import { headerCopy as copy } from "./copy";
import { DesktopNav } from "./desktop-nav";
import { MobileMenu } from "./mobile-menu";
import { authLinks } from "./nav-config";
import { ScrollStateHeader } from "./scroll-state";

/**
 * C02 · Website header. A translucent, blurred bar that hides while scrolling down and returns
 * on the first scroll up. Signed-in visitors get a profile icon instead of Login / Start free.
 * ≥1280 full menu + theme + Login + Start free · 1024–1279 About and theme move into
 * Resources · <1024 logo and the menu sheet (theme sits in its bottom bar).
 * Menu content comes from `getSiteHeader()`.
 */
export async function SiteHeader() {
  const header = await getSiteHeader();

  return (
    <ScrollStateHeader
      data-site-header=""
      className="sticky top-0 z-30 border-b border-transparent bg-card/80 backdrop-blur-xl backdrop-saturate-150 data-scrolled:border-border/60 data-scrolled:bg-card/70 data-scrolled:shadow-[0_8px_30px_-16px_rgb(15_23_42/0.25)] supports-[not(backdrop-filter:blur(0))]:bg-card dark:data-scrolled:bg-card/75"
    >
      {/* Hairline brand gradient along the top edge; it fades in once the page has scrolled. */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-linear-to-r from-accent-500 via-violet-500 to-coral-500 opacity-0 transition-opacity duration-300 in-data-scrolled:opacity-80"
      />
      {/* 1344 - 2×32 padding = the 1280 content width from the design. */}
      <div className="relative mx-auto flex h-16 w-full max-w-400 items-center gap-3 px-4 sm:gap-6 lg:h-18 lg:w-[92%] lg:px-0">
        <Logo
          size={32}
          className="transition-transform duration-300 ease-expo hover:-translate-y-px"
          markClassName="lg:size-9 lg:[&_svg]:size-5"
          wordmarkClassName="max-[359px]:text-[16px] lg:text-[20px]"
        />

        <DesktopNav nav={header.nav} about={header.about} className="hidden flex-1 lg:flex" />

        <div className="ml-auto flex items-center gap-2 sm:gap-3 lg:ml-0">
          <ThemeToggle
            variant="ghost"
            className="hidden size-10 rounded-full border border-border/70 text-(--header-fg-muted) transition-[color,background-color,transform] hover:bg-(--header-hover-bg) hover:text-(--header-fg) active:scale-95 xl:inline-flex [&_svg]:size-[18px] [&_svg]:transition-transform [&_svg]:duration-300 hover:[&_svg]:-rotate-12"
          />
          <AuthSwitch variant="icon">
            <Link
              href={authLinks.login}
              prefetch={false}
              className="hidden h-10 items-center rounded-pill px-4 text-[14px] font-semibold text-(--header-fg-muted) transition-colors hover:bg-(--header-hover-bg) hover:text-(--header-fg) focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none lg:inline-flex"
            >
              {copy.login}
            </Link>
            <Link
              href={authLinks.signup}
              className="group relative hidden h-10 items-center gap-1.5 overflow-hidden rounded-pill bg-linear-to-r from-accent-500 via-violet-500 to-coral-500 px-4.5 text-[14px] font-semibold text-white shadow-[0_10px_24px_-12px_rgb(124_58_237/0.8)] transition-[transform,box-shadow,filter] duration-300 ease-expo hover:-translate-y-px hover:shadow-[0_14px_28px_-12px_rgb(124_58_237/0.9)] hover:brightness-110 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none lg:inline-flex"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 -translate-x-full bg-linear-to-r from-transparent via-white/30 to-transparent transition-transform duration-700 ease-expo group-hover:translate-x-full"
              />
              {copy.startFree}
              <ArrowRight
                aria-hidden="true"
                className="size-4 transition-transform duration-300 group-hover:translate-x-0.5"
              />
            </Link>
          </AuthSwitch>
          <div className="-mr-2 lg:hidden">
            <MobileMenu nav={header.nav} whatsappUrl={header.whatsappUrl} />
          </div>
        </div>
      </div>
    </ScrollStateHeader>
  );
}
