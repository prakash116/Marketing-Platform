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

export function HeroChips({ chips }: { chips: Chip[] }) {
  return (
    <nav aria-label={copy.label}>
      <HeroStagger as="ul" className="flex flex-wrap gap-2">
        {chips.map((chip, index) => (
          <HeroItem key={chip.label} as="li" delay={staggerDelay(index, 0.06, 0.3)}>
            <Link
              href={chip.href}
              prefetch={false}
              className="inline-flex h-11 items-center rounded-pill border border-white/25 bg-white/10 px-4 text-[13px] font-semibold text-white/90 backdrop-blur-sm transition-colors duration-150 hover:border-white/50 hover:bg-white/20 hover:text-white focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:outline-none sm:h-10"
            >
              {chip.label}
            </Link>
          </HeroItem>
        ))}
      </HeroStagger>
    </nav>
  );
}
