import {
  ArrowUpRight,
  Dumbbell,
  GraduationCap,
  Home,
  Scissors,
  ShoppingBag,
  UtensilsCrossed,
} from "lucide-react";
import Link from "next/link";

import { landingCopy } from "@/app/(marketing)/copy";
import { Reveal } from "@/components/motion/reveal";
import { getLookups } from "@/lib/api/landing";
import { cn } from "@/lib/utils";

import { AccentTitle } from "./accent-title";

import type { LookupsResponse } from "@aurevia/shared";
import type { LucideIcon } from "lucide-react";
import type { Route } from "next";

const copy = landingCopy.industries;

const ICONS: Record<string, LucideIcon> = {
  food: UtensilsCrossed,
  beauty: Scissors,
  fitness: Dumbbell,
  fashion: ShoppingBag,
  education: GraduationCap,
  home: Home,
};

/** Per-card palette: tinted wash, glow, icon tile, accent text and hover frame. */
const THEMES = [
  {
    wash: "from-[#ffede4] to-[#fff7f2]",
    glow: "bg-[#fdba74]/50",
    tile: "from-[#ff9a80] to-[#e8603f]",
    accent: "text-[#e8603f]",
    frame: "hover:ring-[#e8603f]/40",
  },
  {
    wash: "from-[#ffe8ef] to-[#fff5f8]",
    glow: "bg-[#f9a8d4]/50",
    tile: "from-[#f472b6] to-[#d63a74]",
    accent: "text-[#d63a74]",
    frame: "hover:ring-[#d63a74]/40",
  },
  {
    wash: "from-[#e3f7ee] to-[#f4fcf8]",
    glow: "bg-[#6ee7b7]/50",
    tile: "from-[#34d399] to-[#119c66]",
    accent: "text-[#119c66]",
    frame: "hover:ring-[#119c66]/40",
  },
  {
    wash: "from-[#f1e8ff] to-[#faf6ff]",
    glow: "bg-[#c4b5fd]/55",
    tile: "from-[#a78bfa] to-[#7c3aed]",
    accent: "text-[#7c3aed]",
    frame: "hover:ring-[#7c3aed]/40",
  },
  {
    wash: "from-[#e4f1ff] to-[#f5f9ff]",
    glow: "bg-[#93c5fd]/55",
    tile: "from-[#60a5fa] to-[#2b7de9]",
    accent: "text-[#2b7de9]",
    frame: "hover:ring-[#2b7de9]/40",
  },
  {
    wash: "from-[#fff5d6] to-[#fffbef]",
    glow: "bg-[#fcd34d]/50",
    tile: "from-[#fbbf24] to-[#d97706]",
    accent: "text-[#b45309]",
    frame: "hover:ring-[#d97706]/40",
  },
] as const;

export interface IndustryCard {
  key: string;
  name: string;
  blurb: string;
  href: Route;
}

/**
 * The six industry cards, each a search of the creator directory. The query is the real
 * category name from `/lookups` when one starts with the card's keyword, else the keyword.
 */
export function industryCards(lookups: LookupsResponse | null): IndustryCard[] {
  return copy.items.map((item) => {
    const match = lookups?.categories.find((c) => c.name.toLowerCase().startsWith(item.match));
    const q = match?.name ?? item.match;
    return {
      key: item.key,
      name: item.name,
      blurb: item.blurb,
      href: `/creators?${new URLSearchParams({ q })}` as Route,
    };
  });
}

export async function IndustriesSection() {
  const cards = industryCards(await getLookups());
  return (
    <section
      aria-labelledby="industries-title"
      className="mx-auto max-w-400 px-4 pt-20 lg:w-[92%] lg:px-0 lg:pt-28"
    >
      <Reveal className="mx-auto max-w-2xl text-center">
        <p className="inline-flex items-center gap-2 rounded-pill border border-accent-200 bg-accent-50 px-3 py-1 text-[12px] font-bold tracking-wider text-accent-700 uppercase dark:border-white/10 dark:bg-white/5 dark:text-accent-300">
          <span
            aria-hidden="true"
            className="size-1.5 rounded-full bg-linear-to-r from-accent-500 to-coral-500"
          />
          {copy.eyebrow}
        </p>
        <h2
          id="industries-title"
          className="mt-4 font-display text-[32px] leading-10 font-extrabold tracking-[-0.02em] text-foreground sm:text-[44px] sm:leading-[52px]"
        >
          <AccentTitle text={copy.title} accent={copy.accent} />
        </h2>
        <p className="mt-4 text-[16px] leading-7 text-text-secondary">{copy.subtitle}</p>
      </Reveal>
      <Reveal
        group
        step={0.06}
        role="list"
        aria-label={copy.gridLabel}
        className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
      >
        {cards.map((card, index) => {
          const Icon = ICONS[card.key] ?? ShoppingBag;
          const theme = THEMES[index % THEMES.length] ?? THEMES[0];
          return (
            <Reveal key={card.key} role="listitem">
              <Link
                href={card.href}
                prefetch={false}
                className={cn(
                  "group relative isolate flex h-full min-h-56 flex-col overflow-hidden rounded-3xl p-6 text-foreground ring-1 ring-black/5 transition-[transform,box-shadow] duration-300 ease-expo hover:-translate-y-1.5 hover:shadow-[0_24px_48px_-24px_rgb(15_23_42/0.35)] hover:ring-2 focus-visible:ring-2 focus-visible:ring-accent-600 focus-visible:ring-offset-2 focus-visible:outline-none sm:p-7 dark:ring-white/10",
                  theme.frame,
                )}
              >
                {/* Card texture: tinted wash, glow, dot corner, grain, giant faded icon. */}
                <span aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
                  <span
                    className={cn(
                      "absolute inset-0 bg-linear-to-br dark:opacity-[0.08]",
                      theme.wash,
                    )}
                  />
                  <span
                    className={cn(
                      "absolute -top-16 -right-16 size-48 rounded-full blur-3xl transition-transform duration-500 group-hover:scale-125 dark:opacity-40",
                      theme.glow,
                    )}
                  />
                  <span className="absolute inset-0 bg-dot-grid mask-[radial-gradient(circle_at_100%_0%,black,transparent_55%)] text-black/[0.07] dark:text-white/[0.08]" />
                  <span className="absolute inset-0 bg-noise opacity-[0.18] mix-blend-soft-light" />
                  <Icon
                    className={cn(
                      "absolute -right-6 -bottom-8 size-40 opacity-[0.08] transition-transform duration-500 ease-expo group-hover:scale-110 group-hover:-rotate-12",
                      theme.accent,
                    )}
                  />
                </span>

                <span className="flex items-start justify-between">
                  <span
                    className={cn(
                      "inline-flex size-12 items-center justify-center rounded-2xl bg-linear-to-br text-white shadow-[0_10px_20px_-8px_rgb(15_23_42/0.4)] ring-4 ring-white/70 transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6 dark:ring-white/10",
                      theme.tile,
                    )}
                  >
                    <Icon className="size-5.5" aria-hidden="true" />
                  </span>
                  <span
                    className={cn(
                      "font-display text-[13px] font-bold tabular-nums opacity-60",
                      theme.accent,
                    )}
                    aria-hidden="true"
                  >
                    {String(index + 1).padStart(2, "0")}
                  </span>
                </span>
                <span className="mt-auto pt-8 font-display text-[21px] leading-7 font-bold">
                  {card.name}
                </span>
                <span className="mt-1 max-w-[30ch] text-[14px] leading-6 text-text-secondary">
                  {card.blurb}
                </span>
                <span
                  className={cn(
                    "mt-4 inline-flex w-fit items-center gap-1.5 rounded-pill bg-white/80 px-3 py-1.5 text-[13px] font-semibold shadow-sm backdrop-blur-sm transition-[gap,background-color] duration-200 group-hover:gap-2.5 group-hover:bg-white dark:bg-white/90",
                    theme.accent,
                  )}
                >
                  {copy.explore}
                  <ArrowUpRight
                    className="size-4 transition-transform duration-250 ease-expo group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    aria-hidden="true"
                  />
                </span>
              </Link>
            </Reveal>
          );
        })}
      </Reveal>
    </section>
  );
}
