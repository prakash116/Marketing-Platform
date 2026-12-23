import {
  computePaymentBreakdown,
  computePayoutBreakdown,
  formatINRCompact,
  rupeesToPaise,
} from "@aurevia/shared";
import {
  BadgeCheck,
  Building2,
  CheckCircle2,
  Clapperboard,
  Landmark,
  ShieldCheck,
  Smartphone,
  Sparkles,
} from "lucide-react";

import { pricingCopy } from "./copy";

import type { PublicPricing } from "@aurevia/shared";

const copy = pricingCopy.hero.flow;

/**
 * The illustration on the right of the pricing hero: one example brief flowing from "agreed"
 * through "business pays" to "creator receives". Every rupee figure comes from the same shared
 * breakdown functions the checkout uses, applied to the live percentages, so the picture can
 * never drift from the real maths.
 */
export function PricingFlow({ rates }: { rates: PublicPricing }) {
  const agreed = rupeesToPaise(copy.exampleRupees);
  const payment = computePaymentBreakdown(agreed, rates);
  const payout = computePayoutBreakdown(agreed, rates);
  const inr = (paise: number) => formatINRCompact(Math.round(paise / 100) * 100);

  return (
    <aside aria-label={copy.label} className="relative mx-auto w-full max-w-[440px] lg:max-w-none">
      {/* Big faint rupee glyph behind everything. */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-10 -right-6 font-display text-[260px] leading-none font-black text-white/[0.06] italic select-none lg:-right-10 lg:text-[320px]"
      >
        ₹
      </span>

      {/* Dashed connector with a travelling dot. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-[72px] bottom-[72px] left-1/2 hidden w-px -translate-x-1/2 border-l border-dashed border-white/25 sm:block"
      >
        <span className="absolute left-1/2 size-2.5 -translate-x-1/2 rounded-full bg-white shadow-[0_0_0_6px_rgb(255_255_255/0.15),0_0_18px_rgb(255_255_255/0.8)] motion-safe:animate-flow-dot" />
      </div>

      {/* Floating assurance chips. */}
      <ul aria-hidden="true" className="pointer-events-none absolute inset-0 hidden sm:block">
        {copy.floating.map((chip, i) => (
          <li
            key={chip}
            className={`absolute inline-flex h-8 items-center gap-1.5 rounded-pill border border-white/20 bg-white/10 px-3 text-[12px] font-semibold whitespace-nowrap shadow-lg backdrop-blur-md motion-safe:animate-float ${FLOAT_POS[i]}`}
            style={{ animationDelay: `${i * 0.9}s` }}
          >
            {i === 0 ? (
              <ShieldCheck className="size-3.5 text-[#86efac]" />
            ) : i === 1 ? (
              <Sparkles className="size-3.5 text-[#ffb39c]" />
            ) : (
              <BadgeCheck className="size-3.5 text-sky-300" />
            )}
            {chip}
          </li>
        ))}
      </ul>

      <ol className="relative flex flex-col gap-5 sm:gap-7">
        {/* 1 · Brief agreed */}
        <li className="sm:mr-auto sm:w-[78%] sm:-rotate-2 lg:-translate-x-2">
          <Card tone="from-white/20 to-white/5">
            <div className="flex items-center justify-between gap-3">
              <Eyebrow icon={Clapperboard}>{copy.brief.eyebrow}</Eyebrow>
              <span className="flex -space-x-2">
                <span className="flex size-7 items-center justify-center rounded-full bg-linear-to-br from-sky-400 to-accent-500 ring-2 ring-[#1f1d4d]">
                  <Building2 className="size-3.5" aria-hidden="true" />
                </span>
                <span className="flex size-7 items-center justify-center rounded-full bg-linear-to-br from-pink-500 to-coral-500 ring-2 ring-[#1f1d4d]">
                  <Sparkles className="size-3.5" aria-hidden="true" />
                </span>
              </span>
            </div>
            <p className="mt-3 font-display text-[30px] leading-none font-extrabold tracking-tight tabular-nums">
              {inr(agreed)}
            </p>
            <p className="mt-2 text-[12.5px] text-white/70">
              {copy.brief.deliverable}
              <span className="mx-1.5 text-white/30">·</span>
              {copy.brief.parties}
            </p>
          </Card>
        </li>

        {/* 2 · Business pays */}
        <li className="sm:ml-auto sm:w-[82%] sm:rotate-1 lg:translate-x-3">
          <Card tone="from-accent-500/40 to-violet-500/10" accent>
            <div className="flex items-center justify-between gap-3">
              <Eyebrow icon={Smartphone}>{copy.business.eyebrow}</Eyebrow>
              <Pill>{copy.business.badge}</Pill>
            </div>
            <p className="mt-3 font-display text-[30px] leading-none font-extrabold tracking-tight tabular-nums">
              {inr(payment.totalPaise)}
            </p>
            <Rows
              rows={[
                [copy.business.fee(rates.platformFeePercent), inr(payment.platformFeePaise)],
                [copy.business.gst(rates.gstPercent), inr(payment.gstPaise)],
              ]}
            />
          </Card>
        </li>

        {/* 3 · Creator receives */}
        <li className="sm:mr-auto sm:w-[80%] sm:-rotate-1 lg:-translate-x-1">
          <Card tone="from-emerald-400/35 to-teal-500/10" accent>
            <div className="flex items-center justify-between gap-3">
              <Eyebrow icon={Landmark}>{copy.creator.eyebrow}</Eyebrow>
              <Pill>
                <CheckCircle2 className="size-3.5 text-[#86efac]" aria-hidden="true" />
                {copy.creator.badge}
              </Pill>
            </div>
            <p className="mt-3 font-display text-[30px] leading-none font-extrabold tracking-tight tabular-nums">
              {inr(payout.netPaise)}
            </p>
            <Rows
              rows={[
                [
                  copy.creator.commission(rates.creatorCommissionPercent),
                  inr(payout.commissionPaise),
                ],
                [copy.creator.tds(rates.tdsPercent), inr(payout.tdsPaise)],
              ]}
            />
          </Card>
        </li>
      </ol>
    </aside>
  );
}

const FLOAT_POS = [
  "top-[2%] right-[-4%] lg:right-[-10%]",
  "top-[44%] left-[-6%] lg:left-[-14%]",
  "bottom-[-3%] right-[2%] lg:right-[-6%]",
] as const;

function Card({
  tone,
  accent = false,
  children,
}: {
  tone: string;
  accent?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div
      className={`relative overflow-hidden rounded-2xl border border-white/15 bg-linear-to-br p-4 shadow-[0_30px_60px_-30px_rgb(2_6_23/0.8)] backdrop-blur-md transition-transform duration-500 ease-expo hover:-translate-y-1 sm:p-5 ${tone}`}
    >
      {accent ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-10 -right-10 size-28 rounded-full bg-white/10 blur-2xl"
        />
      ) : null}
      {children}
    </div>
  );
}

function Eyebrow({ icon: Icon, children }: { icon: typeof Building2; children: React.ReactNode }) {
  return (
    <p className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[0.12em] text-white/75 uppercase">
      <Icon className="size-3.5" aria-hidden="true" />
      {children}
    </p>
  );
}

function Pill({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex h-6 shrink-0 items-center gap-1 rounded-pill bg-white/15 px-2.5 text-[11px] font-semibold whitespace-nowrap">
      {children}
    </span>
  );
}

function Rows({ rows }: { rows: ReadonlyArray<readonly [string, string]> }) {
  return (
    <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[12.5px] text-white/70">
      {rows.map(([label, value]) => (
        <li key={label} className="inline-flex items-center gap-1.5">
          <span>{label}</span>
          <span className="font-semibold text-white tabular-nums">{value}</span>
        </li>
      ))}
    </ul>
  );
}
