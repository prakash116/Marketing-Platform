import {
  BadgeCheck,
  Dumbbell,
  GraduationCap,
  IndianRupee,
  MapPin,
  Shirt,
  Sparkles,
  TrendingUp,
  UtensilsCrossed,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";

import { landingCopy } from "@/app/(marketing)/copy";

import { HeroItem, HeroStagger, staggerDelay } from "./hero-motion";

import type { LookupsResponse } from "@aurevia/shared";
import type { Route } from "next";

const copy = landingCopy.hero.chips;

export interface Chip {
  label: string;
  href: Route;
}

/**
 * Quick searches under the hero. Each one is a real link to the creator directory: category
 * and city chips search by name, the price and verified chips pass filter params.
 */
export function heroChips(lookups: LookupsResponse | null): Chip[] {
  const q = (text: string) => `/creators?${new URLSearchParams({ q: text })}` as Route;
  const categoryQ = (prefix: string, fallback: string) => {
    const match = lookups?.categories.find((c) => c.name.toLowerCase().startsWith(prefix));
    return q(match?.name ?? fallback);
  };
  return [
    { label: copy.food, href: categoryQ("food", "Food") },
    { label: copy.beauty, href: categoryQ("beauty", "Beauty") },
    { label: copy.fitness, href: categoryQ("fitness", "Fitness") },
    { label: copy.fashion, href: categoryQ("fashion", "Fashion") },
    { label: copy.education, href: categoryQ("education", "Education") },
    { label: copy.under5k, href: "/creators?priceMax=5000" },
    { label: copy.verified, href: "/creators?verifiedOnly=true" },
    { label: copy.delhi, href: `/creators?${new URLSearchParams({ city: "Delhi" })}` as Route },
  ];
}

/** Icon and accent per chip, in the order `heroChips` returns them. */
const chipStyles: { icon: LucideIcon; tile: string }[] = [
  { icon: UtensilsCrossed, tile: "bg-[#ffede4] text-[#e8603f]" },
  { icon: Sparkles, tile: "bg-[#ffe8ef] text-[#d63a74]" },
  { icon: Dumbbell, tile: "bg-[#e3f7ee] text-[#119c66]" },
  { icon: Shirt, tile: "bg-[#f1e8ff] text-[#8b3fe0]" },
  { icon: GraduationCap, tile: "bg-[#e4f1ff] text-[#2b7de9]" },
  { icon: IndianRupee, tile: "bg-[#fff5d6] text-[#c98a00]" },
  { icon: BadgeCheck, tile: "bg-[#e0f7f8] text-[#0e9aa7]" },
  { icon: MapPin, tile: "bg-[#eef0ff] text-[#5b5ff0]" },
];

export function HeroChips({ chips }: { chips: Chip[] }) {
  return (
    <nav aria-label={copy.label} className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <span
        aria-hidden="true"
        className="inline-flex items-center gap-1.5 text-[12px] font-semibold tracking-wider text-white/60 uppercase"
      >
        <TrendingUp className="size-3.5 text-coral-400" />
        {copy.label}
      </span>
      <HeroStagger as="ul" className="flex flex-wrap gap-2">
        {chips.map((chip, index) => {
          const style = chipStyles[index % chipStyles.length];
          const Icon = style?.icon;
          return (
            <HeroItem key={chip.label} as="li" delay={staggerDelay(index, 0.06, 0.3)}>
              <Link
                href={chip.href}
                prefetch={false}
                className="group/chip inline-flex h-10 items-center gap-2 rounded-pill border border-white/20 bg-white/10 py-1 pr-3.5 pl-1 text-[13px] font-semibold text-white/90 shadow-[inset_0_1px_0_rgb(255_255_255/0.15)] backdrop-blur-md transition-[background-color,color,border-color,transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-white hover:bg-white hover:text-accent-900 hover:shadow-[0_10px_24px_-10px_rgb(0_0_0/0.45)] focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:outline-none active:translate-y-0 sm:h-9"
              >
                {Icon ? (
                  <span
                    aria-hidden="true"
                    className={`grid size-7 place-items-center rounded-full transition-transform duration-200 group-hover/chip:scale-110 group-hover/chip:-rotate-6 sm:size-6.5 ${style.tile}`}
                  >
                    <Icon className="size-3.5" />
                  </span>
                ) : null}
                {chip.label}
              </Link>
            </HeroItem>
          );
        })}
      </HeroStagger>
    </nav>
  );
}
