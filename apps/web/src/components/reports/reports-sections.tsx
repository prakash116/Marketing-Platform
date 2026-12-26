import { CalendarDays, Check, FileText, ListChecks, Plus, ShieldCheck, Table } from "lucide-react";
import Image from "next/image";

import { AccentTitle } from "@/components/landing/accent-title";
import { Reveal } from "@/components/motion/reveal";
import { cn } from "@/lib/utils";

import { reportsCopy as copy } from "./copy";

import type { LucideIcon } from "lucide-react";

/** Shared section heading. Left-aligned throughout: this page reads like a document. */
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
    <Reveal className="max-w-2xl">
      <p className="inline-flex items-center gap-2 rounded-pill border border-amber-700/20 bg-amber-50 px-3 py-1 text-[12px] font-bold tracking-wider text-amber-900 uppercase dark:border-amber-400/20 dark:bg-amber-400/10 dark:text-amber-200">
        <Icon aria-hidden="true" className="size-3.5" />
        {eyebrow}
      </p>
      <h2
        id={id}
        className="mt-4 font-display text-[30px] leading-9 font-extrabold tracking-[-0.02em] text-balance text-foreground sm:text-[40px] sm:leading-[48px]"
      >
        <AccentTitle text={title} accent={accent} />
      </h2>
      {subtitle ? (
        <p className="mt-4 text-[16px] leading-7 text-text-secondary">{subtitle}</p>
      ) : null}
    </Reveal>
  );
}

/**
 * The report's own contents page: five numbered sections on one sheet, divided by
 * the dashed rules a printed report uses. The last one is tinted, because the
 * whole argument of this page is that it exists at all.
 */
export function AnatomySection() {
  const last = copy.anatomy.items.length - 1;

  return (
    <section
      aria-labelledby="reports-anatomy-title"
      className="mx-auto max-w-400 px-4 pt-20 lg:w-[92%] lg:px-0 lg:pt-28"
    >
      <Heading
        id="reports-anatomy-title"
        eyebrow={copy.anatomy.eyebrow}
        title={copy.anatomy.title}
        accent={copy.anatomy.accent}
        subtitle={copy.anatomy.subtitle}
        icon={ListChecks}
      />

      {/* the contents list keeps a readable measure; the photograph takes the
          space that would otherwise sit empty beside it on a wide screen */}
      <div className="mt-10 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,19rem)] lg:items-start lg:gap-8">
        <Reveal className="overflow-hidden rounded-3xl border border-border bg-card shadow-[0_24px_50px_-36px_rgb(15_23_42/0.5)]">
          <Reveal group step={0.07} role="list">
            {copy.anatomy.items.map((item, index) => (
              <Reveal
                key={item.title}
                role="listitem"
                className={cn(
                  "grid gap-x-5 gap-y-2 px-5 py-6 sm:grid-cols-[auto_minmax(0,1fr)] sm:px-8",
                  index > 0 ? "border-t border-dashed border-border" : "",
                  index === last ? "bg-rose-50/60 dark:bg-rose-500/[0.07]" : "",
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "font-display text-[13px] leading-6 font-extrabold tracking-[0.1em] tabular-nums",
                    index === last
                      ? "text-rose-700 dark:text-rose-300"
                      : "text-amber-800 dark:text-amber-300",
                  )}
                >
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span className="min-w-0">
                  <span className="block font-display text-[19px] leading-6 font-bold text-foreground">
                    {item.title}
                  </span>
                  <span className="mt-2 block max-w-2xl text-[15px] leading-7 text-text-secondary">
                    {item.text}
                  </span>
                </span>
              </Reveal>
            ))}
          </Reveal>
        </Reveal>

        <div className="lg:sticky lg:top-28">
          <Reveal className="overflow-hidden rounded-3xl ring-1 ring-black/5 dark:ring-white/10">
            <Image
              src="/images/features/reports-read.webp"
              alt={copy.anatomy.photo.alt}
              width={1448}
              height={1086}
              sizes="(min-width: 1024px) 19rem, 100vw"
              className="h-56 w-full object-cover object-center sm:h-72 lg:h-[26rem]"
            />
          </Reveal>
          <Reveal>
            <p className="mt-3 text-[14px] leading-6 text-text-secondary">
              {copy.anatomy.photo.caption}
            </p>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

/**
 * Provenance, as an actual table — the only table on the marketing site, because
 * this is the only claim on it that is checkable line by line.
 */
export function SourcesSection() {
  return (
    <section
      aria-labelledby="reports-sources-title"
      className="mx-auto max-w-400 px-4 pt-20 lg:w-[92%] lg:px-0 lg:pt-28"
    >
      <Heading
        id="reports-sources-title"
        eyebrow={copy.sources.eyebrow}
        title={copy.sources.title}
        accent={copy.sources.accent}
        subtitle={copy.sources.subtitle}
        icon={Table}
      />

      <Reveal className="mt-10 overflow-hidden rounded-3xl border border-border bg-card">
        {/* The table scrolls sideways on a phone, so it has to be reachable and
            nameable by keyboard — axe fails a scroll region that is neither. */}
        <div
          role="region"
          aria-labelledby="reports-sources-title"
          // A named region that scrolls must be tabbable or a keyboard-only reader
          // can never reach the right-hand column. WCAG 2.1.1, and axe enforces it.
          // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
          tabIndex={0}
          className="overflow-x-auto focus-visible:ring-2 focus-visible:ring-amber-700 focus-visible:-outline-offset-2 focus-visible:outline-none"
        >
          <table className="w-full min-w-160 border-collapse text-left">
            <thead>
              <tr className="bg-surface-muted">
                <th
                  scope="col"
                  className="px-5 py-3 text-[11px] font-bold tracking-[0.12em] text-text-secondary uppercase"
                >
                  {copy.sources.channelLabel}
                </th>
                <th
                  scope="col"
                  className="px-5 py-3 text-[11px] font-bold tracking-[0.12em] text-text-secondary uppercase"
                >
                  {copy.sources.countLabel}
                </th>
                <th
                  scope="col"
                  className="px-5 py-3 text-[11px] font-bold tracking-[0.12em] text-amber-900 uppercase dark:text-amber-200"
                >
                  {copy.sources.whereLabel}
                </th>
              </tr>
            </thead>
            <tbody>
              {copy.sources.rows.map((row) => (
                <tr key={row.channel} className="border-t border-border">
                  <th
                    scope="row"
                    className="px-5 py-4 align-top text-[15px] leading-6 font-bold text-foreground"
                  >
                    {row.channel}
                  </th>
                  <td className="px-5 py-4 align-top text-[14.5px] leading-6 text-text-secondary">
                    {row.counts}
                  </td>
                  <td className="bg-amber-50/50 px-5 py-4 align-top text-[14.5px] leading-6 font-medium text-foreground dark:bg-amber-400/[0.06]">
                    {row.where}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Reveal>

      <Reveal className="mt-8 max-w-3xl">
        <p className="flex items-start gap-3 rounded-2xl border border-amber-700/20 bg-amber-50 px-4 py-3 text-[14px] leading-6 text-amber-950 dark:border-amber-400/20 dark:bg-amber-400/10 dark:text-amber-100">
          <ShieldCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          {copy.sources.note}
        </p>
      </Reveal>
    </section>
  );
}

/**
 * The month, laid out across the page rather than down it: four moments on one
 * rule, so the report is clearly the last of them and not the only one.
 */
export function CadenceSection() {
  return (
    <section
      aria-labelledby="reports-cadence-title"
      className="mx-auto max-w-400 px-4 pt-20 lg:w-[92%] lg:px-0 lg:pt-28"
    >
      <Heading
        id="reports-cadence-title"
        eyebrow={copy.cadence.eyebrow}
        title={copy.cadence.title}
        accent={copy.cadence.accent}
        subtitle={copy.cadence.subtitle}
        icon={CalendarDays}
      />

      <Reveal group step={0.09} role="list" className="relative mt-12 grid gap-8 md:grid-cols-4">
        {/* the rule the four moments sit on: first dot to last, desktop only */}
        <span
          aria-hidden="true"
          className="absolute top-[7px] left-2 hidden border-t-2 border-dashed border-amber-600/35 md:right-[calc(25%-1.5rem)] md:block"
        />
        {copy.cadence.items.map((item) => (
          <Reveal key={item.title} role="listitem" className="relative flex flex-col">
            <span
              aria-hidden="true"
              className="relative z-10 size-4 shrink-0 rounded-full border-2 border-white bg-linear-to-br from-amber-500 to-orange-600 shadow-sm dark:border-background"
            />
            <p className="mt-4 text-[11px] font-bold tracking-[0.12em] text-amber-900 uppercase dark:text-amber-300">
              {item.when}
            </p>
            <h3 className="mt-2 font-display text-[18px] leading-6 font-bold text-foreground">
              {item.title}
            </h3>
            <p className="mt-2 text-[14.5px] leading-7 text-text-secondary">{item.text}</p>
          </Reveal>
        ))}
      </Reveal>

      <Reveal className="mt-10 max-w-3xl">
        <p className="flex items-start gap-3 rounded-2xl border border-info-border bg-info-soft px-4 py-3 text-[14px] leading-6 text-info-soft-foreground">
          <ShieldCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          {copy.cadence.note}
        </p>
      </Reveal>
    </section>
  );
}

/** Ownership as a quiet strip rather than three more cards. */
export function OwnershipStrip() {
  return (
    <section
      aria-labelledby="reports-ownership-title"
      className="mx-auto max-w-400 px-4 pt-20 lg:w-[92%] lg:px-0 lg:pt-28"
    >
      <Reveal className="rounded-3xl border border-border bg-card p-6 sm:p-8">
        <h2
          id="reports-ownership-title"
          className="font-display text-[22px] leading-7 font-extrabold tracking-tight text-foreground"
        >
          {copy.ownership.title}
        </h2>
        <Reveal group step={0.08} role="list" className="mt-5 grid gap-5 sm:grid-cols-3">
          {copy.ownership.items.map((item) => (
            <Reveal key={item.title} role="listitem" className="flex gap-3">
              <span
                aria-hidden="true"
                className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-amber-100 text-amber-800 dark:bg-amber-400/20 dark:text-amber-200"
              >
                <Check className="size-3.5" />
              </span>
              <span className="min-w-0">
                <span className="block text-[15px] font-bold text-foreground">{item.title}</span>
                <span className="mt-0.5 block text-[14px] leading-6 text-text-secondary">
                  {item.text}
                </span>
              </span>
            </Reveal>
          ))}
        </Reveal>
      </Reveal>
    </section>
  );
}

/** Six questions as native `<details>`, two columns so the page does not end in a stack. */
export function ReportsFaqSection() {
  return (
    <section
      aria-labelledby="reports-faq-title"
      className="mx-auto max-w-400 px-4 pt-20 lg:w-[92%] lg:px-0 lg:pt-28"
    >
      <Heading
        id="reports-faq-title"
        eyebrow={copy.faq.eyebrow}
        title={copy.faq.title}
        accent={copy.faq.accent}
        subtitle={copy.faq.subtitle}
        icon={FileText}
      />
      <Reveal group step={0.05} className="mt-10 grid gap-3 md:grid-cols-2 md:items-start">
        {copy.faq.items.map((item) => (
          <Reveal key={item.q}>
            <details className="group rounded-2xl border border-border bg-card transition-colors duration-200 open:border-amber-700/30 hover:border-amber-700/30">
              <summary className="flex cursor-pointer list-none items-start gap-3 rounded-2xl px-5 py-4 text-[15.5px] leading-6 font-semibold text-foreground focus-visible:ring-2 focus-visible:ring-amber-700 focus-visible:outline-none [&::-webkit-details-marker]:hidden">
                <span className="flex-1">{item.q}</span>
                <span
                  aria-hidden="true"
                  className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-amber-50 text-amber-800 transition-transform duration-250 ease-expo group-open:rotate-45 dark:bg-amber-400/10 dark:text-amber-200"
                >
                  <Plus className="size-4" />
                </span>
              </summary>
              <p className="px-5 pb-5 text-[14.5px] leading-7 text-text-secondary">{item.a}</p>
            </details>
          </Reveal>
        ))}
      </Reveal>
    </section>
  );
}

/** FAQPage structured data for this page's questions. */
export function reportsFaqJsonLd() {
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
