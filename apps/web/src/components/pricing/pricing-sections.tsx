import {
  ArrowRight,
  Building2,
  Calculator,
  Check,
  Crown,
  Gift,
  HelpCircle,
  Plus,
  Rocket,
  Sprout,
  Tag,
  UserRound,
  Zap,
  type LucideIcon,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { landingCopy } from "@/app/(marketing)/copy";
import { AccentTitle } from "@/components/landing/accent-title";
import { Reveal } from "@/components/motion/reveal";
import { cn } from "@/lib/utils";

import { pricingCopy as copy } from "./copy";

import type { PublicPricing } from "@aurevia/shared";
import type { Route } from "next";

const TIER_STYLE: Record<string, { icon: LucideIcon; tile: string }> = {
  basic: { icon: Sprout, tile: "from-[#34d399] to-[#119c66]" },
  starter: { icon: Zap, tile: "from-[#60a5fa] to-[#2b7de9]" },
  growth: { icon: Rocket, tile: "from-[#818cf8] to-[#7c3aed]" },
  pro: { icon: Crown, tile: "from-[#fbbf24] to-[#e8603f]" },
};
/** Budget filter per band, so "browse this band" lands on matching creators. */
const TIER_QUERY: Record<string, string> = {
  basic: "priceMax=999",
  starter: "priceMin=1999&priceMax=4999",
  growth: "priceMin=9999&priceMax=24999",
  pro: "priceMin=35000",
};
const BADGES = [
  "from-[#818cf8] to-[#6366f1]",
  "from-[#f472b6] to-[#d63a74]",
  "from-[#34d399] to-[#119c66]",
  "from-[#fb923c] to-[#e8603f]",
  "from-[#60a5fa] to-[#2b7de9]",
  "from-[#a78bfa] to-[#7c3aed]",
] as const;

function Heading({
  id,
  eyebrow,
  title,
  accent,
  subtitle,
  icon: Icon,
}: {
  id: string;
  eyebrow: string;
  title: string;
  accent: string;
  subtitle?: string;
  icon: LucideIcon;
}) {
  return (
    <Reveal className="mx-auto max-w-2xl text-center">
      <p className="inline-flex items-center gap-2 rounded-pill border border-border bg-card px-3 py-1 text-[12px] font-bold tracking-wider text-accent-700 uppercase dark:text-accent-300">
        <Icon aria-hidden="true" className="size-3.5" />
        {eyebrow}
      </p>
      <h2
        id={id}
        className="mt-4 font-display text-[32px] leading-10 font-extrabold tracking-[-0.02em] text-balance text-foreground sm:text-[44px] sm:leading-[52px]"
      >
        <AccentTitle text={title} accent={accent} />
      </h2>
      {subtitle ? (
        <p className="mt-4 text-[16px] leading-7 text-text-secondary">{subtitle}</p>
      ) : null}
    </Reveal>
  );
}

/** Two "what's included" cards, one per side of the marketplace. */
/** The counter photograph between the calculator and the inclusions. */
export function PricingPhoto() {
  return (
    <section
      aria-label={copy.photo.alt}
      className="mx-auto max-w-400 px-4 pt-20 lg:w-[92%] lg:px-0 lg:pt-28"
    >
      <Reveal>
        <figure className="overflow-hidden rounded-3xl border border-border bg-card shadow-[0_18px_40px_-28px_rgb(15_23_42/0.4)] lg:grid lg:grid-cols-[1.6fr_1fr]">
          <div className="relative aspect-3/2 lg:aspect-auto lg:min-h-80">
            <Image
              src={copy.photo.src}
              alt={copy.photo.alt}
              fill
              sizes="(min-width: 1024px) 56vw, 100vw"
              className="object-cover"
            />
          </div>
          <figcaption className="flex items-center p-6 text-[15px] leading-7 text-muted-foreground sm:p-8 lg:p-10">
            {copy.photo.caption}
          </figcaption>
        </figure>
      </Reveal>
    </section>
  );
}

export function IncludedSection() {
  const sides = [
    { ...copy.included.business, icon: Building2, tone: "from-accent-500 to-violet-500" },
    { ...copy.included.creator, icon: UserRound, tone: "from-emerald-400 to-teal-500" },
  ];
  return (
    <section
      aria-labelledby="pricing-included-title"
      className="mx-auto max-w-400 px-4 pt-20 lg:w-[92%] lg:px-0 lg:pt-28"
    >
      <Heading
        id="pricing-included-title"
        eyebrow={copy.included.eyebrow}
        title={copy.included.title}
        accent={copy.included.accent}
        icon={Gift}
      />
      <Reveal group step={0.1} role="list" className="mt-10 grid gap-5 lg:grid-cols-2">
        {sides.map((side) => {
          const Icon = side.icon;
          return (
            <Reveal
              key={side.title}
              role="listitem"
              className="relative overflow-hidden rounded-3xl border border-border bg-card p-6 shadow-[0_18px_40px_-28px_rgb(15_23_42/0.4)] sm:p-8"
            >
              <span
                aria-hidden="true"
                className={cn("absolute inset-x-0 top-0 h-1 bg-linear-to-r", side.tone)}
              />
              <div className="flex items-center gap-4">
                <span
                  className={cn(
                    "flex size-12 items-center justify-center rounded-2xl bg-linear-to-br text-white shadow-md",
                    side.tone,
                  )}
                >
                  <Icon className="size-6" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="font-display text-[22px] leading-7 font-extrabold tracking-tight text-foreground">
                    {side.title}
                  </h3>
                  <p className="text-[14px] text-text-secondary">{side.tagline}</p>
                </div>
              </div>
              <ul className="mt-6 grid gap-3 sm:grid-cols-2">
                {side.items.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-3 text-[15px] leading-6 text-text-secondary"
                  >
                    <span
                      className={cn(
                        "mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-linear-to-br text-white shadow-sm",
                        side.tone,
                      )}
                    >
                      <Check className="size-3" aria-hidden="true" />
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
              <Link
                href={side.href as Route}
                className="group/cta mt-7 inline-flex h-11 items-center gap-1.5 rounded-pill bg-foreground px-5 text-[14px] font-semibold text-background transition-transform hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-accent-600 focus-visible:ring-offset-2 focus-visible:outline-none"
              >
                {side.cta}
                <ArrowRight
                  className="size-4 transition-transform group-hover/cta:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
            </Reveal>
          );
        })}
      </Reveal>
    </section>
  );
}

/** The four rate bands from the landing copy, each linking into the directory with that budget. */
export function BandsSection() {
  const tiers = landingCopy.pricing.tiers;
  return (
    <section
      aria-labelledby="pricing-bands-title"
      className="mx-auto max-w-400 px-4 pt-20 lg:w-[92%] lg:px-0 lg:pt-28"
    >
      <div className="relative isolate overflow-hidden rounded-3xl border border-border bg-background px-6 py-12 sm:px-10 lg:px-16 lg:py-16">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute inset-0 bg-dot-grid mask-[radial-gradient(ellipse_at_top,black,transparent_60%)] text-accent-500/20" />
          <div className="absolute -top-32 left-1/2 size-[420px] -translate-x-1/2 rounded-full bg-accent-500/15 blur-3xl" />
        </div>
        <Heading
          id="pricing-bands-title"
          eyebrow={copy.bands.eyebrow}
          title={copy.bands.title}
          accent={copy.bands.accent}
          subtitle={copy.bands.subtitle}
          icon={Tag}
        />
        <Reveal
          group
          step={0.08}
          role="list"
          className="mt-10 grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
        >
          {tiers.map((tier) => {
            const style = TIER_STYLE[tier.key] ?? TIER_STYLE.basic;
            const Icon = style?.icon ?? Sprout;
            return (
              <Reveal
                key={tier.key}
                role="listitem"
                className={cn(
                  "group/tier relative flex flex-col overflow-hidden rounded-3xl border bg-card p-6 shadow-[0_18px_40px_-28px_rgb(15_23_42/0.4)] transition-[transform,box-shadow] duration-300 ease-expo hover:-translate-y-1 hover:shadow-[0_28px_50px_-28px_rgb(99_102_241/0.5)]",
                  tier.popular ? "border-accent-500/60" : "border-border",
                )}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={cn(
                      "flex size-11 items-center justify-center rounded-2xl bg-linear-to-br text-white shadow-md transition-transform duration-300 group-hover/tier:scale-105 group-hover/tier:-rotate-6",
                      style?.tile,
                    )}
                  >
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  {tier.popular ? (
                    <span className="rounded-pill bg-linear-to-r from-[#fbbf24] to-coral-500 px-3 py-1 text-[11px] font-bold tracking-wide text-white uppercase shadow-md">
                      {copy.bands.popular}
                    </span>
                  ) : null}
                </div>
                <p className="mt-5 text-[15px] font-bold text-foreground">{tier.name}</p>
                <p className="mt-1 font-display text-[26px] leading-8 font-extrabold tracking-[-0.02em] whitespace-nowrap text-foreground tabular-nums">
                  {tier.range}
                </p>
                <p className="text-[12px] text-text-secondary">{copy.bands.perDeliverable}</p>
                <p className="mt-4 flex-1 border-t border-border pt-4 text-[14px] leading-6 text-text-secondary">
                  {tier.blurb}
                </p>
                <Link
                  href={`/creators?${TIER_QUERY[tier.key] ?? ""}` as Route}
                  className="mt-5 inline-flex items-center gap-1 text-[14px] font-semibold text-accent-700 underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-accent-600 focus-visible:outline-none dark:text-accent-300"
                >
                  {copy.bands.cta}
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </Reveal>
            );
          })}
        </Reveal>
      </div>
    </section>
  );
}

/** `FAQPage` structured data for the pricing questions. */
export function pricingFaqJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: copy.faq.items.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };
}

/** Pricing FAQ as native details, numbered like the landing FAQ. */
export function PricingFaqSection({ rates }: { rates: PublicPricing }) {
  const facts = copy.faq.facts;
  const rows: ReadonlyArray<readonly [string, string]> = [
    facts.rows.monthly,
    facts.rows.listing,
    facts.rows.fee(rates.platformFeePercent),
    facts.rows.gst(rates.gstPercent),
    facts.rows.commission(rates.creatorCommissionPercent),
    facts.rows.tds(rates.tdsPercent),
  ];

  return (
    <section
      aria-labelledby="pricing-faq-title"
      className="mx-auto max-w-400 px-4 pt-20 lg:w-[92%] lg:px-0 lg:pt-28"
    >
      <div className="to-coral-50/60 relative isolate overflow-hidden rounded-3xl border border-border bg-linear-to-br from-accent-50 via-background px-5 py-12 sm:px-8 lg:px-14 lg:py-16 dark:border-white/10 dark:from-white/[0.04] dark:via-transparent dark:to-white/[0.03]">
        <FaqBackdrop />

        <div className="grid gap-10 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)] lg:gap-16">
          <Reveal className="lg:sticky lg:top-28 lg:self-start">
            <p className="inline-flex items-center gap-2 rounded-pill border border-border bg-card px-3 py-1 text-[12px] font-bold tracking-wider text-accent-700 uppercase shadow-sm dark:text-accent-300">
              <HelpCircle aria-hidden="true" className="size-3.5 text-coral-500" />
              {copy.faq.eyebrow}
            </p>
            <h2
              id="pricing-faq-title"
              className="mt-4 font-display text-[32px] leading-10 font-extrabold tracking-[-0.02em] text-balance text-foreground sm:text-[44px] sm:leading-[52px]"
            >
              <AccentTitle text={copy.faq.title} accent={copy.faq.accent} />
            </h2>
            <p className="mt-4 max-w-sm text-[16px] leading-7 text-text-secondary">
              {copy.faq.subtitle}
            </p>

            <div className="relative mt-8 overflow-hidden rounded-3xl bg-linear-to-br from-[#161436] via-[#2b2a6e] to-[#5b3fd0] p-6 text-white shadow-[0_30px_60px_-30px_rgb(49_46_129/0.7)]">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -top-16 -right-12 size-48 rounded-full bg-coral-500/40 blur-3xl"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-20 -left-10 size-48 rounded-full bg-sky-400/30 blur-3xl"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-noise opacity-[0.18] mix-blend-overlay"
              />
              <p className="relative font-display text-[18px] font-bold">{facts.title}</p>
              <dl className="relative mt-4 divide-y divide-white/10">
                {rows.map(([label, value]) => (
                  <div key={label} className="flex items-center justify-between gap-4 py-2.5">
                    <dt className="text-[14px] text-white/75">{label}</dt>
                    <dd className="font-display text-[20px] leading-none font-extrabold tabular-nums">
                      {value}
                    </dd>
                  </div>
                ))}
              </dl>
              <div className="relative mt-5 flex flex-wrap gap-2.5">
                <a
                  href="#pricing-calc-title"
                  className="inline-flex h-10 items-center gap-2 rounded-pill bg-white px-4 text-[14px] font-semibold text-accent-900 transition-transform hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-white/80 focus-visible:outline-none"
                >
                  <Calculator className="size-4" aria-hidden="true" />
                  {facts.calculator}
                </a>
                <Link
                  href="/signup"
                  className="inline-flex h-10 items-center gap-2 rounded-pill border border-white/30 bg-white/10 px-4 text-[14px] font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-white/80 focus-visible:outline-none"
                >
                  {facts.start}
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </Reveal>

          <Reveal group step={0.06} className="flex flex-col gap-3">
            {copy.faq.items.map((item, index) => (
              <Reveal key={item.q}>
                <details
                  open={index === 0}
                  className="group rounded-2xl border border-border bg-card/90 shadow-[0_18px_40px_-30px_rgb(15_23_42/0.4)] backdrop-blur-sm transition-[border-color,box-shadow,transform] duration-300 ease-expo open:border-accent-500/50 open:shadow-[0_24px_50px_-28px_rgb(99_102_241/0.5)] hover:-translate-y-0.5 hover:border-accent-300 dark:bg-white/[0.04] dark:hover:border-white/20"
                >
                  <summary className="flex cursor-pointer list-none items-center gap-4 rounded-2xl px-5 py-4 text-[16px] leading-6 font-semibold text-foreground focus-visible:ring-2 focus-visible:ring-accent-600 focus-visible:outline-none [&::-webkit-details-marker]:hidden">
                    <span
                      aria-hidden="true"
                      className={cn(
                        "grid size-9 shrink-0 place-items-center rounded-xl bg-linear-to-br text-[12px] font-bold text-white shadow-sm",
                        BADGES[index % BADGES.length],
                      )}
                    >
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span className="flex-1">{item.q}</span>
                    <span
                      aria-hidden="true"
                      className="grid size-8 shrink-0 place-items-center rounded-full bg-accent-50 text-accent-700 transition-[transform,background-color,color] duration-250 ease-expo group-open:rotate-45 group-open:bg-accent-600 group-open:text-white dark:bg-white/10 dark:text-accent-300"
                    >
                      <Plus className="size-4" />
                    </span>
                  </summary>
                  <div className="px-5 pb-5 sm:pl-[4.6rem]">
                    <p className="border-l-2 border-accent-200 pl-4 text-[15px] leading-7 text-text-secondary dark:border-accent-500/40">
                      {item.a}
                    </p>
                  </div>
                </details>
              </Reveal>
            ))}
          </Reveal>
        </div>
      </div>
    </section>
  );
}

function FaqBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
      <div className="absolute inset-0 bg-dot-grid mask-[radial-gradient(ellipse_at_top_right,black,transparent_65%)] text-accent-500/25" />
      <div className="absolute -top-32 -right-24 size-[420px] rounded-full bg-accent-500/15 blur-3xl motion-safe:animate-blob-drift-slow" />
      <div className="absolute -bottom-32 -left-20 size-[380px] rounded-full bg-coral-500/15 blur-3xl motion-safe:animate-blob-drift" />
    </div>
  );
}
