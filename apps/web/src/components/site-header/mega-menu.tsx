import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { NavigationMenu } from "radix-ui";

import { DynamicIcon } from "@/components/icons/dynamic-icon";
import { getIcon } from "@/components/icons/icon-registry";
import { cn } from "@/lib/utils";
import type { SiteCta, SiteLink, SiteNavMenu } from "@/types/site";

import { asRoute, isActivePath } from "./nav-config";

import type { ReactNode } from "react";

export interface MegaMenuProps {
  menu: SiteNavMenu;
  pathname: string;
  /** Items shown only below 1280px (e.g. About, which is a top-level link from xl). */
  collapsedItems?: SiteLink[];
  /** Extra footer content shown only below 1280px (e.g. the theme toggle). */
  collapsedFooter?: ReactNode;
}

/**
 * Icon tile colours, cycled by position so neighbouring items never share one. Each pairs a
 * light tint with a saturated icon colour; the dark theme swaps in translucent tints.
 */
const tones = [
  "bg-[#eef0ff] text-[#5b5ff0] ring-[#5b5ff0]/15 dark:bg-[#5b5ff0]/15 dark:text-[#a5a8ff]",
  "bg-[#e3f7ee] text-[#119c66] ring-[#119c66]/15 dark:bg-[#119c66]/15 dark:text-[#5ad6a3]",
  "bg-[#ffede4] text-[#e8603f] ring-[#e8603f]/15 dark:bg-[#e8603f]/15 dark:text-[#ff9a80]",
  "bg-[#e4f1ff] text-[#2b7de9] ring-[#2b7de9]/15 dark:bg-[#2b7de9]/15 dark:text-[#7db6ff]",
  "bg-[#ffe8ef] text-[#d63a74] ring-[#d63a74]/15 dark:bg-[#d63a74]/15 dark:text-[#ff8fb6]",
  "bg-[#fff5d6] text-[#c98a00] ring-[#c98a00]/15 dark:bg-[#c98a00]/15 dark:text-[#ffd166]",
  "bg-[#f1e8ff] text-[#8b3fe0] ring-[#8b3fe0]/15 dark:bg-[#8b3fe0]/15 dark:text-[#c59bff]",
  "bg-[#e0f7f8] text-[#0e9aa7] ring-[#0e9aa7]/15 dark:bg-[#0e9aa7]/15 dark:text-[#5fd8e2]",
] as const;

export const toneFor = (index: number) => tones[index % tones.length] ?? tones[0];

/** Body of a desktop mega menu panel. Rendered inside NavigationMenu.Content. */
export function MegaMenu({ menu, pathname, collapsedItems = [], collapsedFooter }: MegaMenuProps) {
  const { icon: promoIcon, ...promo } = menu.promo;

  return (
    <div className="grid grid-cols-[minmax(0,1fr)_320px] gap-4 p-4 xl:grid-cols-[minmax(0,1fr)_400px]">
      <div className="flex flex-col px-2 pt-2">
        <p className="px-2 text-[11px] leading-4 font-bold tracking-[0.08em] text-muted-foreground uppercase">
          {menu.title}
        </p>
        <ul
          className={cn(
            "mt-3 grid grid-cols-2 gap-x-3 gap-y-2 pb-4",
            menu.columnMajor && "grid-flow-col grid-rows-3",
          )}
        >
          {menu.items.map((item, index) => (
            <li key={item.href}>
              <MegaMenuLink item={item} pathname={pathname} tone={toneFor(index)} />
            </li>
          ))}
          {collapsedItems.map((item, index) => (
            <li key={item.href} className="xl:hidden">
              <MegaMenuLink
                item={item}
                pathname={pathname}
                tone={toneFor(menu.items.length + index)}
              />
            </li>
          ))}
        </ul>
        <div className="mt-auto flex items-center justify-between gap-4 rounded-xl bg-linear-to-r from-[#eef0ff] via-[#fdf2f8] to-[#ffede4] px-4 py-3 dark:from-white/5 dark:via-white/[0.03] dark:to-white/5">
          <p className="text-[13px] leading-5 font-medium text-foreground/75">{menu.footer.text}</p>
          <div className="flex shrink-0 items-center gap-3">
            {collapsedFooter ? <div className="xl:hidden">{collapsedFooter}</div> : null}
            <ArrowLink cta={menu.footer.cta} />
          </div>
        </div>
      </div>

      <div className="flex flex-col rounded-2xl bg-linear-to-b from-[#f3f1ff] to-[#fff4ee] p-4 ring-1 ring-accent-900/5 dark:from-white/5 dark:to-white/[0.02] dark:ring-white/10">
        <div
          aria-hidden="true"
          className="group/promo relative isolate flex aspect-16/8 items-center justify-center overflow-hidden rounded-xl bg-linear-to-br from-[#4f46e5] via-[#7c3aed] to-[#ff7a59]"
        >
          <div className="absolute inset-0 bg-dot-grid mask-[radial-gradient(ellipse_at_center,black_30%,transparent_75%)] text-white/20" />
          <div className="absolute -top-10 -left-10 size-40 rounded-full bg-white/20 blur-2xl" />
          <div className="absolute -right-8 -bottom-12 size-40 rounded-full bg-[#ffd166]/40 blur-2xl" />
          <span className="absolute size-20 rounded-full bg-white/25 [animation-duration:2.4s] motion-safe:animate-ping" />
          <span className="relative flex size-14 items-center justify-center rounded-full bg-white text-[#5b3fe0] shadow-[0_10px_30px_-6px_rgb(0_0_0/0.35)] transition-transform duration-200 group-hover/promo:scale-110">
            <DynamicIcon name={promoIcon} className="size-6 translate-x-0.5" strokeWidth={2} />
          </span>
          <span className="absolute top-3 left-3 rounded-pill bg-white/20 px-2.5 py-1 text-[11px] font-semibold tracking-wide text-white backdrop-blur-sm">
            1:00
          </span>
        </div>
        <p className="mt-5 font-display text-[16px] leading-6 font-bold text-foreground">
          {promo.title}
        </p>
        <p className="mt-1 text-[13px] leading-5 text-muted-foreground">{promo.description}</p>
        <ArrowLink cta={promo.cta} className="mt-4" />
      </div>
    </div>
  );
}

function ArrowLink({ cta, className }: { cta: SiteCta; className?: string }) {
  return (
    <NavigationMenu.Link asChild>
      <Link
        href={asRoute(cta.href)}
        prefetch={false}
        className={cn(
          "inline-flex w-fit shrink-0 items-center gap-1 rounded-sm text-[13px] leading-5 font-semibold text-primary hover:underline",
          className,
        )}
      >
        {cta.title} <ArrowRight className="size-3.5" aria-hidden="true" />
      </Link>
    </NavigationMenu.Link>
  );
}

function MegaMenuLink({
  item,
  pathname,
  tone,
}: {
  item: SiteLink;
  pathname: string;
  tone: string;
}) {
  const hasIcon = getIcon(item.icon) !== undefined;
  return (
    <NavigationMenu.Link asChild active={isActivePath(pathname, item.href)}>
      <Link
        href={asRoute(item.href)}
        prefetch={false}
        className="group/item relative flex items-start gap-4 rounded-xl p-3.5 ring-1 ring-transparent transition-[background-color,box-shadow,transform] duration-200 outline-none hover:-translate-y-0.5 hover:bg-card hover:shadow-[0_10px_30px_-14px_rgb(49_46_129/0.35)] hover:ring-border/70 focus-visible:bg-card focus-visible:ring-accent-400 data-active:bg-muted"
      >
        {hasIcon ? (
          <span
            className={cn(
              "flex size-11 shrink-0 items-center justify-center rounded-xl ring-1 transition-transform duration-200 group-hover/item:scale-110 group-hover/item:-rotate-6",
              tone,
            )}
          >
            <DynamicIcon name={item.icon} className="size-5" aria-hidden="true" />
          </span>
        ) : null}
        <span className="min-w-0 pt-0.5">
          <span className="flex items-center gap-1.5 text-[15px] leading-5 font-semibold text-foreground">
            {item.title}
            <ArrowRight
              aria-hidden="true"
              className="size-3.5 -translate-x-1 text-accent-500 opacity-0 transition-[opacity,transform] duration-200 group-hover/item:translate-x-0 group-hover/item:opacity-100"
            />
          </span>
          {item.description ? (
            <span className="mt-1 block text-[13px] leading-5 text-muted-foreground">
              {item.description}
            </span>
          ) : null}
        </span>
      </Link>
    </NavigationMenu.Link>
  );
}
