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
 * C02 · Website header. Signed-in visitors get a profile icon instead of Login / Start free.
 * ≥1280 full menu + theme + Login · 1024–1279 About and theme move into
 * Resources · <1024 logo, small Start free and the menu sheet (theme sits in
 * its bottom bar). Menu content comes from `getSiteHeader()`.
 */
export async function SiteHeader() {
  const header = await getSiteHeader();

  return (
    <ScrollStateHeader
      data-site-header=""
      className="sticky top-0 z-30 border-b border-border bg-card/80 backdrop-blur"
    >
      {/* 1344 - 2×32 padding = the 1280 content width from the design. */}
      <div className="relative mx-auto flex h-16 w-full max-w-336 items-center gap-3 px-4 sm:gap-6 lg:h-18 lg:px-8">
        <Logo
          size={32}
          markClassName="lg:size-9 lg:[&_svg]:size-5"
          wordmarkClassName="max-[359px]:text-[16px] lg:text-[20px]"
        />

        <DesktopNav nav={header.nav} about={header.about} className="hidden flex-1 lg:flex" />

        <div className="ml-auto flex items-center gap-2 sm:gap-3 lg:ml-0">
          <ThemeToggle
            variant="ghost"
            className="hidden size-11 text-(--header-fg-muted) hover:bg-(--header-hover-bg) hover:text-(--header-fg) xl:inline-flex [&_svg]:size-5"
          />
          <AuthSwitch variant="icon">
            <Button
              variant="secondary"
              size="lg"
              className="hidden h-11 rounded-pill border-(--header-outline) bg-(--header-outline-bg) text-[14px] text-(--header-fg) hover:bg-(--header-hover-bg) lg:inline-flex"
              asChild
            >
              <Link href={authLinks.login} prefetch={false}>
                Login
              </Link>
            </Button>
            <Button
              size="lg"
              className="relative h-9 rounded-pill bg-foreground px-4 text-[13px] text-background after:absolute after:inset-x-0 after:-inset-y-1 hover:bg-foreground/90 lg:h-11 lg:px-6 lg:text-[14px] lg:after:hidden"
              asChild
            >
              <Link href={authLinks.signup}>Start free</Link>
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
