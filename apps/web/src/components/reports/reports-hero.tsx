import { ArrowRight, Check, FileText } from "lucide-react";
import Link from "next/link";

import { AccentTitle } from "@/components/landing/accent-title";
import { authLinks } from "@/components/site-header/nav-config";

import { reportsCopy } from "./copy";
import { ReportSheet } from "./report-sheet";

const copy = reportsCopy.hero;

/**
 * Top of /features/reports.
 *
 * The page is about a piece of paper, so the hero is laid out like one: warm
 * ledger stock, ruled lines behind the type, and the sheet itself sitting on the
 * right where a reader's eye lands second.
 */
export function ReportsHero() {
  return (
    <section className="relative isolate overflow-hidden px-4 pt-10 pb-16 lg:px-0 lg:pt-16 lg:pb-24">
      <Backdrop />

      <div className="mx-auto grid max-w-400 gap-12 lg:w-[92%] lg:grid-cols-[minmax(0,1fr)_minmax(0,430px)] lg:items-center lg:gap-16">
        <div className="max-w-2xl">
          <span className="inline-flex h-8 items-center gap-2 rounded-pill border border-amber-700/20 bg-amber-50 px-3.5 text-[11px] font-bold tracking-[0.14em] text-amber-900 uppercase dark:border-amber-400/20 dark:bg-amber-400/10 dark:text-amber-200">
            <FileText className="size-3.5" aria-hidden="true" />
            {copy.eyebrow}
          </span>

          <h1 className="mt-5 font-display text-[38px] leading-[1.05] font-extrabold tracking-[-0.03em] text-balance text-foreground sm:text-[52px] lg:text-[58px]">
            <AccentTitle text={copy.title} accent={copy.accent} />
          </h1>

          <p className="mt-6 max-w-xl text-[16px] leading-7 text-text-secondary sm:text-[17px] sm:leading-8">
            {copy.intro}
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              href={`${authLinks.signup}?ref=reports`}
              className="group inline-flex h-12 items-center gap-2 rounded-pill bg-linear-to-r from-amber-700 to-orange-700 px-6 text-[15px] font-semibold text-white shadow-[0_16px_30px_-14px_rgb(180_83_9/0.9)] transition hover:-translate-y-px hover:brightness-110 focus-visible:ring-2 focus-visible:ring-amber-700 focus-visible:ring-offset-2 focus-visible:outline-none"
            >
              {copy.primary}
              <ArrowRight
                className="size-4 transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
            <a
              href="#reports-anatomy-title"
              className="hover:bg-surface-muted inline-flex h-12 items-center gap-2 rounded-pill border border-border bg-card px-6 text-[15px] font-semibold text-foreground transition-colors focus-visible:ring-2 focus-visible:ring-amber-700 focus-visible:outline-none"
            >
              {copy.secondary}
            </a>
          </div>

          <ul className="mt-7 flex flex-wrap gap-x-6 gap-y-2">
            {copy.assurances.map((item) => (
              <li
                key={item}
                className="inline-flex items-center gap-2 text-[13.5px] font-medium text-text-secondary"
              >
                <Check className="size-4 text-amber-700 dark:text-amber-300" aria-hidden="true" />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <ReportSheet />
      </div>
    </section>
  );
}

function Backdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <div className="absolute inset-0 bg-linear-to-b from-amber-50/90 via-background to-background dark:from-amber-400/[0.06] dark:via-background dark:to-background" />
      {/* ruled lines, the way a ledger page is ruled: horizontal only */}
      <div className="absolute inset-0 bg-[linear-gradient(to_bottom,rgb(15_23_42/0.055)_1px,transparent_1px)] [mask-image:radial-gradient(ellipse_at_top,black,transparent_72%)] bg-size-[100%_34px] dark:bg-[linear-gradient(to_bottom,rgb(255_255_255/0.06)_1px,transparent_1px)]" />
      <div className="absolute -top-28 right-[12%] size-[360px] rounded-full bg-orange-400/15 blur-3xl motion-safe:animate-blob-drift" />
    </div>
  );
}
