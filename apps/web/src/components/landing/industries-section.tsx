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
import { fadeUp, stagger } from "@/lib/motion";
import { cn } from "@/lib/utils";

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

const TINTS = [
  "bg-tint-peach",
  "bg-tint-rose",
  "bg-tint-mint",
  "bg-tint-lavender",
  "bg-tint-sky",
  "bg-tint-mint",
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
      className="mx-auto max-w-300 px-4 pt-20 lg:px-8 lg:pt-28"
    >
      <Reveal className="mx-auto max-w-2xl text-center">
        <p className="text-[13px] font-semibold tracking-wide text-accent-600 uppercase">
          {copy.eyebrow}
        </p>
        <h2
          id="industries-title"
          className="mt-3 font-display text-[32px] leading-10 font-extrabold tracking-[-0.02em] text-foreground sm:text-[40px] sm:leading-12"
        >
          {copy.title}
        </h2>
        <p className="mt-4 text-[16px] leading-7 text-text-secondary">{copy.subtitle}</p>
      </Reveal>
      <Reveal
        variants={stagger(0.06)}
        role="list"
        aria-label={copy.gridLabel}
        className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
      >
        {cards.map((card, index) => {
          const Icon = ICONS[card.key] ?? ShoppingBag;
          return (
            <Reveal key={card.key} variants={fadeUp} role="listitem">
              <Link
                href={card.href}
                prefetch={false}
                className={cn(
                  "group flex h-full flex-col rounded-2xl p-6 text-foreground transition-[transform,box-shadow] duration-250 ease-expo hover:-translate-y-1 hover:shadow-card-hover focus-visible:ring-2 focus-visible:ring-accent-600 focus-visible:ring-offset-2 focus-visible:outline-none",
                  TINTS[index % TINTS.length],
                )}
              >
                <span className="inline-flex size-11 items-center justify-center rounded-xl bg-card text-accent-700 shadow-card">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <span className="mt-5 flex items-center justify-between gap-2 font-display text-[20px] leading-7 font-bold">
                  {card.name}
                  <ArrowUpRight
                    className="size-5 shrink-0 text-accent-700 transition-transform duration-250 ease-expo group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    aria-hidden="true"
                  />
                </span>
                <span className="mt-1 text-[14px] leading-6 text-text-secondary">{card.blurb}</span>
              </Link>
            </Reveal>
          );
        })}
      </Reveal>
    </section>
  );
}
