"use client";

import {
  computePaymentBreakdown,
  computePayoutBreakdown,
  formatINRCompact,
  type PublicPricing,
} from "@aurevia/shared";
import { Building2, Calculator, IndianRupee, UserRound } from "lucide-react";
import { useId, useState } from "react";

import { AccentTitle } from "@/components/landing/accent-title";
import { cn } from "@/lib/utils";

import { pricingCopy as copy } from "./copy";

const MAX_RUPEES = 10_000_000;
const DEFAULT_RUPEES = 5000;

/** Parses the typed amount into whole rupees within range; anything else is 0. */
export function parseRupees(raw: string): number {
  const digits = raw.replace(/[^\d]/g, "");
  if (!digits) return 0;
  return Math.min(Number(digits), MAX_RUPEES);
}

const inr = (paise: number) => formatINRCompact(Math.round(paise / 100) * 100);

/**
 * Live two-sided breakdown: what the business pays and what the creator receives for one agreed
 * amount, using the same pure money math the API uses and the percentages it returned.
 */
export function PricingCalculator({ rates }: { rates: PublicPricing }) {
  const id = useId();
  const [rupees, setRupees] = useState(DEFAULT_RUPEES);
  const [text, setText] = useState(String(DEFAULT_RUPEES));
  const paise = rupees * 100;
  const pay = computePaymentBreakdown(paise, rates);
  const payout = computePayoutBreakdown(paise, rates);

  const choose = (value: number) => {
    setRupees(value);
    setText(String(value));
  };

  return (
    <section
      aria-labelledby="pricing-calc-title"
      className="mx-auto max-w-400 px-4 pt-20 lg:w-[92%] lg:px-0 lg:pt-28"
    >
      <div className="mx-auto max-w-2xl text-center">
        <p className="inline-flex items-center gap-2 rounded-pill border border-border bg-card px-3 py-1 text-[12px] font-bold tracking-wider text-accent-700 uppercase dark:text-accent-300">
          <Calculator aria-hidden="true" className="size-3.5" />
          {copy.calculator.eyebrow}
        </p>
        <h2
          id="pricing-calc-title"
          className="mt-4 font-display text-[32px] leading-10 font-extrabold tracking-[-0.02em] text-balance text-foreground sm:text-[44px] sm:leading-[52px]"
        >
          <AccentTitle text={copy.calculator.title} accent={copy.calculator.accent} />
        </h2>
        <p className="mt-4 text-[16px] leading-7 text-text-secondary">{copy.calculator.subtitle}</p>
      </div>

      <div className="mt-10 rounded-[1.75rem] bg-linear-to-br from-accent-500/40 via-violet-500/30 to-coral-500/40 p-px shadow-[0_24px_50px_-24px_rgb(15_23_42/0.45)]">
        <div className="rounded-[calc(1.75rem-1px)] bg-card p-5 sm:p-7 lg:p-9">
          {/* Amount input and presets. */}
          <div className="grid gap-5 lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)] lg:items-end">
            <div>
              <label htmlFor={`${id}-amount`} className="text-[13px] font-semibold text-foreground">
                {copy.calculator.amountLabel}
              </label>
              <div className="mt-2 flex h-14 items-center gap-2 rounded-2xl border-2 border-border bg-background px-4 transition-colors focus-within:border-accent-500">
                <IndianRupee className="size-5 text-text-secondary" aria-hidden="true" />
                <input
                  id={`${id}-amount`}
                  inputMode="numeric"
                  autoComplete="off"
                  value={text}
                  onChange={(event) => {
                    setText(event.target.value);
                    setRupees(parseRupees(event.target.value));
                  }}
                  onBlur={() => setText(rupees ? String(rupees) : "")}
                  className="w-full bg-transparent font-display text-[26px] font-extrabold tracking-tight text-foreground tabular-nums outline-none"
                />
              </div>
            </div>
            <div>
              <p className="text-[11px] font-bold tracking-[0.14em] text-text-secondary uppercase">
                {copy.calculator.presetsLabel}
              </p>
              <div
                role="group"
                aria-label={copy.calculator.presetsLabel}
                className="mt-2 flex flex-wrap gap-2"
              >
                {copy.calculator.presets.map((value) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={rupees === value}
                    onClick={() => choose(value)}
                    className={cn(
                      "inline-flex h-10 items-center rounded-pill border px-4 text-[14px] font-semibold tabular-nums transition-colors focus-visible:ring-2 focus-visible:ring-accent-600 focus-visible:outline-none",
                      rupees === value
                        ? "border-transparent bg-linear-to-r from-accent-500 via-violet-500 to-coral-500 text-white shadow-md"
                        : "border-border bg-background text-foreground hover:border-accent-500",
                    )}
                  >
                    {inr(value * 100)}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Two columns: business pays, creator receives. */}
          <div className="mt-8 grid gap-5 lg:grid-cols-2" aria-live="polite">
            <Column
              icon={Building2}
              tone="from-accent-500 to-violet-500"
              title={copy.calculator.business.title}
              rows={[
                { label: copy.calculator.business.agreed, paise: pay.amountPaise },
                {
                  label: copy.calculator.business.fee(rates.platformFeePercent),
                  paise: pay.platformFeePaise,
                  sign: "+",
                },
                {
                  label: copy.calculator.business.gst(rates.gstPercent),
                  paise: pay.gstPaise,
                  sign: "+",
                },
              ]}
              totalLabel={copy.calculator.business.total}
              totalPaise={pay.totalPaise}
              note={copy.calculator.business.note}
            />
            <Column
              icon={UserRound}
              tone="from-emerald-400 to-teal-500"
              title={copy.calculator.creator.title}
              rows={[
                { label: copy.calculator.creator.agreed, paise: payout.grossPaise },
                {
                  label: copy.calculator.creator.commission(rates.creatorCommissionPercent),
                  paise: payout.commissionPaise,
                  sign: "−",
                },
                {
                  label: copy.calculator.creator.tds(rates.tdsPercent),
                  paise: payout.tdsPaise,
                  sign: "−",
                },
              ]}
              totalLabel={copy.calculator.creator.net}
              totalPaise={payout.netPaise}
              note={copy.calculator.creator.note}
            />
          </div>
          <p className="mt-4 text-[12px] text-text-secondary">{copy.calculator.rounding}</p>
        </div>
      </div>
    </section>
  );
}

function Column({
  icon: Icon,
  tone,
  title,
  rows,
  totalLabel,
  totalPaise,
  note,
}: {
  icon: typeof Building2;
  tone: string;
  title: string;
  rows: { label: string; paise: number; sign?: "+" | "−" }[];
  totalLabel: string;
  totalPaise: number;
  note: string;
}) {
  return (
    <div className="relative overflow-hidden rounded-3xl border border-border bg-background p-5 sm:p-6">
      <span
        aria-hidden="true"
        className={cn("absolute inset-x-0 top-0 h-1 bg-linear-to-r", tone)}
      />
      <div className="flex items-center gap-3">
        <span
          className={cn(
            "flex size-10 items-center justify-center rounded-xl bg-linear-to-br text-white shadow-md",
            tone,
          )}
        >
          <Icon className="size-5" aria-hidden="true" />
        </span>
        <h3 className="font-display text-[20px] font-extrabold tracking-tight text-foreground">
          {title}
        </h3>
      </div>
      <dl className="mt-5 space-y-3">
        {rows.map((row) => (
          <div key={row.label} className="flex items-baseline justify-between gap-4">
            <dt className="text-[14px] text-text-secondary">{row.label}</dt>
            <dd className="text-[15px] font-semibold text-foreground tabular-nums">
              {row.sign ? <span className="mr-1 text-text-secondary">{row.sign}</span> : null}
              {inr(row.paise)}
            </dd>
          </div>
        ))}
        <div className="flex items-baseline justify-between gap-4 border-t border-border pt-4">
          <dt className="text-[15px] font-bold text-foreground">{totalLabel}</dt>
          <dd className="font-display text-[28px] leading-none font-extrabold tracking-tight text-foreground tabular-nums">
            {inr(totalPaise)}
          </dd>
        </div>
      </dl>
      <p className="mt-4 text-[13px] leading-5 text-text-secondary">{note}</p>
    </div>
  );
}
