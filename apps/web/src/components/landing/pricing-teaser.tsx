import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { landingCopy } from "@/app/(marketing)/copy";
import { Reveal } from "@/components/motion/reveal";
import { fadeUp, stagger } from "@/lib/motion";
import { cn } from "@/lib/utils";

import type { Route } from "next";

const copy = landingCopy.pricing;
/** Same destination as the header's Pricing item. */
export const PRICING_HREF = "/pricing" as Route;

/** Four rate bands from `copy.ts`, the popular one lifted and outlined in the accent. */
export function PricingTeaser() {
  return (
    <section
      aria-labelledby="pricing-title"
      className="mx-auto max-w-300 px-4 pt-20 lg:px-8 lg:pt-28"
    >
      <Reveal className="mx-auto max-w-2xl text-center">
        <p className="text-[13px] font-semibold tracking-wide text-accent-600 uppercase">
          {copy.eyebrow}
        </p>
        <h2
          id="pricing-title"
          className="mt-3 font-display text-[32px] leading-10 font-extrabold tracking-[-0.02em] text-foreground sm:text-[40px] sm:leading-12"
        >
          {copy.title}
        </h2>
        <p className="mt-4 text-[16px] leading-7 text-text-secondary">{copy.subtitle}</p>
      </Reveal>
      <Reveal
        variants={stagger(0.08)}
        role="list"
        className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:items-end"
      >
        {copy.tiers.map((tier) => (
          <Reveal key={tier.key} variants={fadeUp} role="listitem">
            <div
              className={cn(
                "relative flex h-full flex-col rounded-2xl border p-6",
                tier.popular
                  ? "border-accent-600 bg-card shadow-card-hover lg:-translate-y-3"
                  : "border-border bg-card shadow-card",
              )}
            >
              {tier.popular ? (
                <span className="absolute -top-3 left-6 rounded-pill bg-accent-600 px-3 py-1 text-[11px] font-bold tracking-wide text-white uppercase">
                  {copy.popular}
                </span>
              ) : null}
              <p className="text-[15px] font-semibold text-foreground">{tier.name}</p>
              <p className="mt-3 font-display text-[24px] leading-8 font-extrabold tracking-[-0.02em] whitespace-nowrap text-foreground tabular-nums">
                {tier.range}
              </p>
              <p className="text-[12px] text-muted-foreground">{copy.perDeliverable}</p>
              <p className="mt-4 text-[14px] leading-6 text-text-secondary">{tier.blurb}</p>
            </div>
          </Reveal>
        ))}
      </Reveal>
      <div className="mt-8 text-center">
        <Link
          href={PRICING_HREF}
          className="inline-flex h-12 items-center gap-1.5 rounded-pill border border-border bg-card px-6 text-[15px] font-semibold text-foreground transition-colors hover:border-accent-600 hover:text-accent-700 focus-visible:ring-2 focus-visible:ring-accent-600 focus-visible:outline-none"
        >
          {copy.cta}
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
