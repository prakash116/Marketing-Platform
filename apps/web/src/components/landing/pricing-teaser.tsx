import { ArrowRight, Crown, Rocket, Sprout, Tag, Zap, type LucideIcon } from "lucide-react";
import Link from "next/link";

import { landingCopy } from "@/app/(marketing)/copy";
import { Reveal } from "@/components/motion/reveal";
import { cn } from "@/lib/utils";

import { AccentTitle } from "./accent-title";

import type { Route } from "next";

const copy = landingCopy.pricing;
/** Same destination as the header's Pricing item. */
export const PRICING_HREF = "/pricing" as Route;

/** Icon and accent per tier key. */
const TIER_STYLE: Record<string, { icon: LucideIcon; tile: string; glow: string }> = {
  basic: { icon: Sprout, tile: "from-[#34d399] to-[#119c66]", glow: "bg-[#6ee7b7]/40" },
  starter: { icon: Zap, tile: "from-[#60a5fa] to-[#2b7de9]", glow: "bg-[#93c5fd]/45" },
  growth: { icon: Rocket, tile: "from-[#818cf8] to-[#7c3aed]", glow: "bg-[#a5b4fc]/50" },
  pro: { icon: Crown, tile: "from-[#fbbf24] to-[#e8603f]", glow: "bg-[#fdba74]/45" },
};

/**
 * Four rate bands from `copy.ts` on a textured band. Each tier has its own icon and accent;
 * the popular one is a dark card with a gradient frame, lifted above the rest.
 */
export function PricingTeaser() {
  return (
    <section
      aria-labelledby="pricing-title"
      className="mx-auto max-w-400 px-4 pt-20 lg:w-[92%] lg:px-0 lg:pt-28"
    >
      <div className="relative isolate overflow-hidden rounded-3xl px-4 py-12 ring-1 ring-accent-900/5 sm:px-8 lg:px-12 lg:py-16 dark:ring-white/10">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute inset-0 bg-linear-to-b from-[#eef4ff] via-[#f6f3ff] to-[#fff4ec] dark:from-[#141b2e] dark:via-[#1b1d38] dark:to-[#2a1d1f]" />
          <div className="absolute -top-40 left-1/2 size-[32rem] -translate-x-1/2 rounded-full bg-[#a5b4fc]/40 blur-3xl motion-safe:animate-blob-drift dark:bg-[#6366f1]/20" />
          <div className="absolute -bottom-32 -left-20 size-96 rounded-full bg-[#93c5fd]/35 blur-3xl dark:bg-[#3b82f6]/15" />
          <div className="absolute -right-20 -bottom-32 size-96 rounded-full bg-[#fdba74]/35 blur-3xl motion-safe:animate-blob-drift-slow dark:bg-[#f97316]/15" />
          <div className="absolute inset-0 bg-[linear-gradient(to_right,rgb(255_255_255/0.4)_1px,transparent_1px),linear-gradient(to_bottom,rgb(255_255_255/0.4)_1px,transparent_1px)] mask-[radial-gradient(ellipse_at_50%_0%,black,transparent_60%)] bg-[size:44px_44px] dark:opacity-10" />
          <div className="absolute inset-0 bg-noise opacity-[0.2] mix-blend-soft-light" />
          <div className="absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-white to-transparent dark:via-white/20" />
        </div>

        <Reveal className="mx-auto max-w-2xl text-center">
          <p className="inline-flex items-center gap-2 rounded-pill border border-white/80 bg-white/70 px-3 py-1 text-[12px] font-bold tracking-wider text-accent-700 uppercase shadow-sm backdrop-blur-sm dark:border-white/10 dark:bg-white/5 dark:text-accent-300">
            <Tag aria-hidden="true" className="size-3.5 text-coral-500" />
            {copy.eyebrow}
          </p>
          <h2
            id="pricing-title"
            className="mt-4 font-display text-[32px] leading-10 font-extrabold tracking-[-0.02em] text-foreground sm:text-[44px] sm:leading-[52px]"
          >
            <AccentTitle text={copy.title} accent={copy.accent} />
          </h2>
          <p className="mt-4 text-[16px] leading-7 text-text-secondary">{copy.subtitle}</p>
        </Reveal>
        <Reveal
          group
          step={0.08}
          role="list"
          className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4 lg:items-stretch"
        >
          {copy.tiers.map((tier) => {
            const style = TIER_STYLE[tier.key] ?? TIER_STYLE.basic;
            const Icon = style?.icon ?? Sprout;
            return (
              <Reveal
                key={tier.key}
                role="listitem"
                className={cn(tier.popular && "lg:-translate-y-4")}
              >
                <div
                  className={cn(
                    "h-full rounded-3xl p-[2px] transition-transform duration-300 ease-expo hover:-translate-y-1.5",
                    tier.popular
                      ? "bg-linear-to-br from-accent-400 via-[#c084fc] to-coral-400 shadow-[0_30px_60px_-24px_rgb(99_102_241/0.6)]"
                      : "bg-white/70 shadow-[0_18px_40px_-26px_rgb(15_23_42/0.4)] dark:bg-white/10",
                  )}
                >
                  <div
                    className={cn(
                      "group/tier relative isolate flex h-full flex-col overflow-hidden rounded-[calc(1.5rem-2px)] p-6",
                      tier.popular
                        ? "bg-linear-to-br from-[#1e1b4b] via-[#2e1065] to-[#3b1d3a] text-white"
                        : "bg-white/85 text-foreground backdrop-blur-md dark:bg-[#151a2c]",
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        "absolute -top-12 -right-12 -z-10 size-36 rounded-full blur-2xl transition-transform duration-500 group-hover/tier:scale-125",
                        style?.glow,
                      )}
                    />
                    {tier.popular ? (
                      <span
                        aria-hidden="true"
                        className="absolute inset-0 -z-10 bg-dot-grid text-white/[0.08]"
                      />
                    ) : null}
                    <div className="flex items-center justify-between">
                      <span
                        aria-hidden="true"
                        className={cn(
                          "grid size-11 place-items-center rounded-2xl bg-linear-to-br text-white shadow-md transition-transform duration-300 group-hover/tier:scale-110 group-hover/tier:-rotate-6",
                          style?.tile,
                        )}
                      >
                        <Icon className="size-5" />
                      </span>
                      {tier.popular ? (
                        <span className="rounded-pill bg-linear-to-r from-[#fbbf24] to-coral-500 px-3 py-1 text-[11px] font-bold tracking-wide text-white uppercase shadow-md">
                          {copy.popular}
                        </span>
                      ) : null}
                    </div>
                    <p
                      className={cn(
                        "mt-5 text-[15px] font-bold",
                        tier.popular ? "text-white" : "text-foreground",
                      )}
                    >
                      {tier.name}
                    </p>
                    <p
                      className={cn(
                        "mt-2 font-display text-[26px] leading-8 font-extrabold tracking-[-0.02em] whitespace-nowrap tabular-nums",
                        tier.popular
                          ? "bg-linear-to-r from-white to-[#fbcfe8] bg-clip-text text-transparent"
                          : "text-foreground",
                      )}
                    >
                      {tier.range}
                    </p>
                    <p
                      className={cn(
                        "text-[12px]",
                        tier.popular ? "text-white/60" : "text-muted-foreground",
                      )}
                    >
                      {copy.perDeliverable}
                    </p>
                    <p
                      className={cn(
                        "mt-4 border-t pt-4 text-[14px] leading-6",
                        tier.popular
                          ? "border-white/10 text-white/80"
                          : "border-border/70 text-text-secondary",
                      )}
                    >
                      {tier.blurb}
                    </p>
                  </div>
                </div>
              </Reveal>
            );
          })}
        </Reveal>
        <div className="mt-10 text-center">
          <Link
            href={PRICING_HREF}
            prefetch={false}
            className="group/cta inline-flex h-12 items-center gap-1.5 rounded-pill bg-foreground px-6 text-[15px] font-semibold text-background shadow-[0_12px_28px_-12px_rgb(15_23_42/0.6)] transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-accent-600 focus-visible:ring-offset-2 focus-visible:outline-none"
          >
            {copy.cta}
            <ArrowRight
              className="size-4 transition-transform duration-200 group-hover/cta:translate-x-0.5"
              aria-hidden="true"
            />
          </Link>
        </div>
      </div>
    </section>
  );
}
