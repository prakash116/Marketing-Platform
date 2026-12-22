import { LogIn } from "lucide-react";
import Link from "next/link";

import { Logo } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { getSiteHeader } from "@/lib/api/site";

import { AuthSwitch } from "./auth-switch";
import { DesktopNav } from "./desktop-nav";
import { MobileMenu } from "./mobile-menu";
import { authLinks } from "./nav-config";
import { ScrollStateHeader } from "./scroll-state";

/**
 * C02 · Website header. Signed-in visitors get a profile icon instead of Login.
 * ≥1280 full menu + theme + Login · 1024–1279 About and theme move into
 * Resources · <1024 logo and the menu sheet (theme sits in
 * its bottom bar). Menu content comes from `getSiteHeader()`.
 */
export async function SiteHeader() {
  const header = await getSiteHeader();

  return (
    <ScrollStateHeader
      data-site-header=""
      className="sticky top-0 z-30 bg-card transition-shadow duration-200 data-scrolled:shadow-[0_6px_24px_-12px_rgb(15_23_42/0.18)]"
    >
      {/* 1344 - 2×32 padding = the 1280 content width from the design. */}
      <div className="relative mx-auto flex h-16 w-full max-w-400 items-center gap-3 px-4 sm:gap-6 lg:h-18 lg:w-[92%] lg:px-0">
        <Logo
          size={32}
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
            <Button
              variant="secondary"
              size="lg"
              className="hidden h-10 gap-2 rounded-pill border-(--header-outline) bg-(--header-outline-bg) px-4 text-[14px] text-(--header-fg) hover:border-accent-300 hover:bg-accent-50 hover:text-accent-800 lg:inline-flex"
              asChild
            >
              <Link href={authLinks.login} prefetch={false}>
                <LogIn aria-hidden="true" className="size-4" />
                Login
              </Link>
            </Button>
          </AuthSwitch>
          <div className="-mr-2 lg:hidden">
            <MobileMenu nav={header.nav} whatsappUrl={header.whatsappUrl} />
          </div>
        </div>
      </div>
    </ScrollStateHeader>
  );
}
