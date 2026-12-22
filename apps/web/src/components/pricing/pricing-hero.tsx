import { ArrowRight, CheckCircle2, Percent, Tag, Wallet } from "lucide-react";
import Link from "next/link";

import { AccentTitle } from "@/components/landing/accent-title";
import { authLinks } from "@/components/site-header/nav-config";

import { pricingCopy as copy } from "./copy";

import type { PublicPricing } from "@aurevia/shared";

/**
 * Top of /pricing: the shared textured panel with the promise, four assurance pills, two CTAs
 * and, when the rates endpoint answered, the two live percentages in a glass card.
 */
export function PricingHero({ rates }: { rates: PublicPricing | null }) {
  return (
    <section className="relative px-4 lg:px-0">
      <div className="relative isolate mx-auto max-w-400 overflow-hidden rounded-b-3xl text-white lg:w-[92%] lg:rounded-3xl lg:shadow-[0_24px_60px_-30px_rgb(49_46_129/0.45)] dark:lg:shadow-none">
        <Backdrop />

        <div className="relative grid gap-10 px-5 pt-12 pb-12 sm:px-8 lg:grid-cols-[minmax(0,1fr)_400px] lg:items-center lg:gap-14 lg:px-14 lg:pt-16 lg:pb-16">
          <div className="max-w-2xl">
            <span className="inline-flex h-8 items-center gap-2 rounded-pill border border-white/20 bg-white/10 px-3.5 text-[11px] font-bold tracking-[0.14em] uppercase backdrop-blur-sm">
              <Tag className="size-3.5 text-[#ffb39c]" aria-hidden="true" />
              {copy.hero.eyebrow}
            </span>

            <h1 className="mt-5 font-display text-[40px] leading-[1.02] font-extrabold tracking-[-0.03em] text-balance sm:text-[56px] lg:text-[64px]">
              <AccentTitle text={copy.hero.title} accent={copy.hero.accent} tone="light" />
            </h1>
            <p className="mt-6 max-w-xl text-[16px] leading-7 text-white/80 sm:text-[18px] sm:leading-8">
              {copy.hero.intro}
            </p>

            <ul className="mt-6 flex flex-wrap gap-2">
              {copy.hero.pills.map((pill) => (
                <li
                  key={pill}
                  className="inline-flex h-9 items-center gap-2 rounded-pill border border-white/15 bg-white/10 px-3.5 text-[13px] font-medium backdrop-blur-sm"
                >
                  <CheckCircle2 className="size-4 text-[#86efac]" aria-hidden="true" />
                  {pill}
                </li>
              ))}
            </ul>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href={authLinks.signup}
                className="group inline-flex h-12 items-center gap-2 rounded-pill bg-linear-to-r from-accent-500 via-violet-500 to-coral-500 px-6 text-[15px] font-semibold text-white shadow-[0_16px_30px_-14px_rgb(124_58_237/0.9)] transition hover:-translate-y-px hover:brightness-110 focus-visible:ring-2 focus-visible:ring-white/80 focus-visible:ring-offset-2 focus-visible:ring-offset-surface-dark focus-visible:outline-none"
              >
                {copy.hero.primary}
                <ArrowRight
                  className="size-4 transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
              <Link
                href="/creators"
                className="inline-flex h-12 items-center gap-2 rounded-pill border border-white/30 bg-white/10 px-6 text-[15px] font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-white/80 focus-visible:outline-none"
              >
                {copy.hero.secondary}
              </Link>
            </div>
          </div>

          {rates ? (
            <aside aria-label={copy.hero.eyebrow} className="relative">
              <div className="rounded-3xl border border-white/15 bg-white/10 p-5 shadow-[0_30px_60px_-30px_rgb(2_6_23/0.7)] backdrop-blur-md sm:p-6">
                <RateRow
                  icon={Percent}
                  tone="from-accent-500 to-violet-500"
                  value={rates.platformFeePercent}
                  label={copy.hero.feeLabel}
                  note={copy.hero.feeNote(rates.gstPercent)}
                />
                <div aria-hidden="true" className="my-4 h-px bg-white/10" />
                <RateRow
                  icon={Wallet}
                  tone="from-pink-500 to-coral-500"
                  value={rates.creatorCommissionPercent}
                  label={copy.hero.commissionLabel}
                  note={copy.hero.commissionNote(rates.tdsPercent)}
                />
              </div>
            </aside>
          ) : null}
        </div>
      </div>
    </section>
  );
}

function RateRow({
  icon: Icon,
  tone,
  value,
  label,
  note,
}: {
  icon: typeof Percent;
  tone: string;
  value: number;
  label: string;
  note: string;
}) {
  return (
    <div className="flex items-center gap-4">
      <span
        className={`flex size-12 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br text-white shadow-md ${tone}`}
      >
        <Icon className="size-5" aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <p className="font-display text-[34px] leading-none font-extrabold tracking-tight tabular-nums">
          {value}%
        </p>
        <p className="mt-1 text-[14px] font-semibold">{label}</p>
        <p className="text-[12px] text-white/65">{note}</p>
      </div>
    </div>
  );
}

function Backdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <div className="absolute inset-0 bg-linear-to-br from-[#161436] via-[#2b2a6e] via-55% to-[#6d4bd8]" />
      <div className="absolute -top-32 right-[20%] size-[440px] rounded-full bg-coral-500/30 blur-3xl motion-safe:animate-blob-drift" />
      <div className="absolute -bottom-40 -left-20 size-[420px] rounded-full bg-sky-500/25 blur-3xl motion-safe:animate-blob-drift-slow" />
      <div className="absolute inset-0 bg-[repeating-linear-gradient(135deg,rgb(255_255_255/0.045)_0_1px,transparent_1px_14px)] [mask-image:linear-gradient(to_bottom,black,transparent_55%)]" />
      <div className="absolute inset-y-0 left-0 w-2/3 bg-[radial-gradient(rgb(255_255_255/0.35)_1px,transparent_1px)] [mask-image:radial-gradient(ellipse_at_top_left,black,transparent_70%)] bg-size-[22px_22px] opacity-60" />
      <div className="absolute top-1/2 right-[14%] hidden -translate-y-1/2 lg:block">
        {[640, 480, 320].map((size) => (
          <span
            key={size}
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/[0.07]"
            style={{ width: size, height: size }}
          />
        ))}
      </div>
      <div className="absolute inset-0 bg-noise opacity-[0.18] mix-blend-overlay" />
    </div>
  );
}
