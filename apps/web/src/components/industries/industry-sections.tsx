import { ArrowRight, ArrowUpRight, Plus, ShieldCheck } from "lucide-react";
import Link from "next/link";

import { AccentTitle } from "@/components/landing/accent-title";
import { Reveal } from "@/components/motion/reveal";
import { cn } from "@/lib/utils";

import { SHARED, industriesCopy } from "./copy";
import { INDUSTRY_ICONS, INDUSTRY_PALETTES, INDUSTRY_SLUGS, type IndustrySlug } from "./industries";

import type { Route } from "next";

function Heading({
  id,
  eyebrow,
  title,
  accent,
  subtitle,
  slug,
  align = "left",
}: {
  id: string;
  eyebrow: string;
  title: string;
  accent: string;
  subtitle?: string;
  slug: IndustrySlug;
  align?: "left" | "center";
}) {
  const palette = INDUSTRY_PALETTES[slug];
  return (
    <Reveal className={cn("max-w-2xl", align === "center" && "mx-auto text-center")}>
      <p
        className={cn(
          "inline-flex items-center gap-2 rounded-pill px-3 py-1 text-[12px] font-bold tracking-wider uppercase",
          palette.soft,
        )}
      >
        <span aria-hidden="true" className={cn("size-1.5 rounded-full", palette.dot)} />
        {eyebrow}
      </p>
      <h2
        id={id}
        className="mt-4 font-display text-[30px] leading-9 font-extrabold tracking-[-0.02em] text-foreground sm:text-[40px] sm:leading-[48px]"
      >
        <AccentTitle text={title} accent={accent} />
      </h2>
      {subtitle ? (
        <p className="mt-4 text-[16px] leading-7 text-text-secondary">{subtitle}</p>
      ) : null}
    </Reveal>
  );
}

const SECTION = "mx-auto max-w-400 px-4 pt-20 lg:w-[92%] lg:px-0 lg:pt-28";

/** The week: five moments on a day strip, each tagged with its channel. */
export function WeekSection({ slug }: { slug: IndustrySlug }) {
  const copy = industriesCopy.industries[slug].week;
  const palette = INDUSTRY_PALETTES[slug];
  return (
    <section aria-labelledby="industry-week-title" className={cn(SECTION, "scroll-mt-24")}>
      <Heading id="industry-week-title" slug={slug} {...copy} />
      <Reveal group step={0.08} className="relative mt-12">
        <span
          aria-hidden="true"
          className="absolute top-[1.15rem] right-8 left-8 hidden border-t-2 border-dashed border-border lg:block"
        />
        <div role="list" className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
          {copy.moments.map((m) => (
            <Reveal key={`${m.day}-${m.time}`} role="listitem">
              <div className="relative flex h-full flex-col rounded-2xl border border-border bg-card p-5">
                <div className="flex items-center gap-3">
                  <span
                    className={cn(
                      "grid size-9 shrink-0 place-items-center rounded-xl text-[12px] font-extrabold",
                      palette.tile,
                    )}
                  >
                    {m.day}
                  </span>
                  <span className="text-text-tertiary text-[12.5px] font-semibold tabular-nums">
                    {m.time}
                  </span>
                </div>
                <p className="mt-4 flex-1 text-[15px] leading-6 font-semibold text-foreground">
                  {m.what}
                </p>
                <span
                  className={cn(
                    "mt-4 inline-flex w-fit rounded-pill px-2.5 py-1 text-[11.5px] font-bold",
                    palette.soft,
                  )}
                >
                  {m.channel}
                </span>
              </div>
            </Reveal>
          ))}
        </div>
      </Reveal>
    </section>
  );
}

/** What we run: four cards, each with a sample message in a chat bubble. */
export function PlaysSection({ slug }: { slug: IndustrySlug }) {
  const copy = industriesCopy.industries[slug].plays;
  const palette = INDUSTRY_PALETTES[slug];
  return (
    <section aria-labelledby="industry-plays-title" className={SECTION}>
      <Heading id="industry-plays-title" slug={slug} {...copy} />
      <Reveal group step={0.07} className="mt-12 grid gap-5 md:grid-cols-2">
        {copy.items.map((play, index) => (
          <Reveal key={play.title}>
            <article className="flex h-full flex-col overflow-hidden rounded-3xl border border-border bg-card">
              <div className="flex items-center justify-between px-6 pt-5">
                <span
                  className={cn("rounded-pill px-2.5 py-1 text-[11.5px] font-bold", palette.soft)}
                >
                  {play.channel}
                </span>
                <span
                  className={cn(
                    "font-display text-[13px] font-bold tabular-nums opacity-60",
                    palette.text,
                  )}
                  aria-hidden="true"
                >
                  {String(index + 1).padStart(2, "0")}
                </span>
              </div>
              <h3 className="px-6 pt-4 font-display text-[20px] leading-7 font-bold text-foreground">
                {play.title}
              </h3>
              <p className="px-6 pt-2 text-[14.5px] leading-6 text-text-secondary">{play.body}</p>
              <div
                className={cn(
                  "mt-5 flex-1 bg-linear-to-br px-6 pt-5 pb-6 dark:from-white/[0.03] dark:to-transparent",
                  palette.wash,
                )}
              >
                <p className="ml-auto max-w-[92%] rounded-2xl rounded-br-md bg-white px-4 py-3 text-[13.5px] leading-5 text-slate-900 shadow-sm ring-1 ring-black/5">
                  {play.sample}
                </p>
              </div>
            </article>
          </Reveal>
        ))}
      </Reveal>
    </section>
  );
}

/**
 * The rhythm section takes one of three shapes:
 *  - calendar: a year strip of seasons (restaurants, retail)
 *  - flow: one visit as a vertical chain (salons, clinics)
 *  - journey: one customer across stages, as a staircase (gyms, coaching)
 */
export function RhythmSection({ slug }: { slug: IndustrySlug }) {
  const copy = industriesCopy.industries[slug].rhythm;
  const palette = INDUSTRY_PALETTES[slug];

  let body;
  if (copy.kind === "calendar") {
    body = (
      <div
        role="list"
        className={cn(
          "mt-12 grid gap-4 sm:grid-cols-2",
          copy.stages.length > 4 ? "lg:grid-cols-6" : "lg:grid-cols-4",
        )}
      >
        {copy.stages.map((s, i) => (
          <Reveal key={s.label} role="listitem">
            <div
              className={cn(
                "relative flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-linear-to-b p-5 dark:from-white/[0.03] dark:to-transparent",
                palette.wash,
              )}
            >
              <span
                className={cn(
                  "font-display text-[13px] font-bold tabular-nums opacity-60",
                  palette.text,
                )}
                aria-hidden="true"
              >
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className="mt-3 font-display text-[19px] leading-6 font-extrabold text-foreground">
                {s.label}
              </span>
              <span className="mt-2 text-[13.5px] leading-6 text-text-secondary">{s.detail}</span>
            </div>
          </Reveal>
        ))}
      </div>
    );
  } else if (copy.kind === "flow") {
    body = (
      <div
        role="list"
        className="relative mt-12 ml-4 flex max-w-2xl flex-col gap-6 border-l-2 border-dashed border-border pl-8"
      >
        {copy.stages.map((s, i) => (
          <Reveal key={s.label} role="listitem">
            <div className="relative">
              <span
                aria-hidden="true"
                className={cn(
                  "absolute top-1.5 -left-[2.6rem] grid size-6 place-items-center rounded-full text-[11px] font-extrabold ring-4 ring-background",
                  palette.tile,
                )}
              >
                {i + 1}
              </span>
              <div className="rounded-2xl border border-border bg-card px-5 py-4">
                <p className="font-display text-[17px] leading-6 font-bold text-foreground">
                  {s.label}
                </p>
                <p className="mt-1 text-[14px] leading-6 text-text-secondary">{s.detail}</p>
              </div>
            </div>
          </Reveal>
        ))}
      </div>
    );
  } else {
    body = (
      <div role="list" className="mt-12 grid gap-3 lg:grid-cols-6 lg:items-end">
        {copy.stages.map((s, i) => (
          <Reveal key={s.label} role="listitem" className="h-full">
            <div
              className="flex h-full flex-col justify-end rounded-2xl border border-border bg-card p-5"
              style={{ minHeight: `${9 + i * 1.5}rem` }}
            >
              <span
                className={cn(
                  "grid size-8 place-items-center rounded-lg text-[12px] font-extrabold",
                  palette.tile,
                )}
                aria-hidden="true"
              >
                {i + 1}
              </span>
              <span className="mt-4 font-display text-[16px] leading-6 font-bold text-foreground">
                {s.label}
              </span>
              <span className="mt-1 text-[13px] leading-5 text-text-secondary">{s.detail}</span>
            </div>
          </Reveal>
        ))}
      </div>
    );
  }

  return (
    <section aria-labelledby="industry-rhythm-title" className={SECTION}>
      <Heading id="industry-rhythm-title" slug={slug} {...copy} />
      <Reveal group step={0.06}>
        {body}
      </Reveal>
      <Reveal className="text-text-tertiary mt-6 max-w-2xl text-[14px] leading-6">
        <p>{copy.note}</p>
      </Reveal>
    </section>
  );
}

/** What we will not do, plus the five feature pages this one is built from. */
export function HonestyStrip({ slug }: { slug: IndustrySlug }) {
  const copy = industriesCopy.industries[slug].honesty;
  const palette = INDUSTRY_PALETTES[slug];
  return (
    <section aria-labelledby="industry-honesty-title" className={SECTION}>
      <Reveal className="grid gap-8 rounded-3xl border border-border bg-card p-7 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] lg:p-10">
        <div>
          <h2
            id="industry-honesty-title"
            className="inline-flex items-center gap-2 font-display text-[22px] leading-7 font-extrabold text-foreground"
          >
            <ShieldCheck className={cn("size-5", palette.text)} aria-hidden="true" />
            {copy.title}
          </h2>
          <ul className="mt-5 grid gap-3 sm:grid-cols-3">
            {copy.items.map((item) => (
              <li
                key={item}
                className="rounded-2xl border border-border p-4 text-[14px] leading-6 text-text-secondary"
              >
                {item}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="text-text-tertiary text-[12px] font-bold tracking-wider uppercase">
            {SHARED.featuresLabel}
          </p>
          <ul className="mt-3 flex flex-col gap-2">
            {SHARED.features.map((f) => (
              <li key={f.href}>
                <Link
                  href={f.href as Route}
                  className={cn(
                    "group flex items-center justify-between rounded-xl border border-border px-4 py-2.5 text-[14px] font-semibold text-foreground transition hover:bg-muted focus-visible:ring-2 focus-visible:outline-none",
                    palette.ring,
                  )}
                >
                  {f.label}
                  <ArrowRight
                    className="text-text-tertiary size-4 transition-transform group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </Reveal>
    </section>
  );
}

/** Five questions as native `<details>`. */
export function IndustryFaqSection({ slug }: { slug: IndustrySlug }) {
  const copy = industriesCopy.industries[slug].faq;
  const palette = INDUSTRY_PALETTES[slug];
  return (
    <section aria-labelledby="industry-faq-title" className={SECTION}>
      <Heading
        id="industry-faq-title"
        slug={slug}
        eyebrow={copy.eyebrow}
        title={copy.title}
        accent={copy.accent}
      />
      <Reveal group step={0.05} className="mt-10 grid gap-3 md:grid-cols-2 md:items-start">
        {copy.items.map((item) => (
          <Reveal key={item.q}>
            <details
              className={cn(
                "group rounded-2xl border border-border bg-card transition-colors duration-200",
                palette.border,
              )}
            >
              <summary
                className={cn(
                  "flex cursor-pointer list-none items-start gap-3 rounded-2xl px-5 py-4 text-[15.5px] leading-6 font-semibold text-foreground focus-visible:ring-2 focus-visible:outline-none [&::-webkit-details-marker]:hidden",
                  palette.ring,
                )}
              >
                <span className="flex-1">{item.q}</span>
                <span
                  aria-hidden="true"
                  className={cn(
                    "mt-0.5 grid size-7 shrink-0 place-items-center rounded-full transition-transform duration-250 ease-expo group-open:rotate-45",
                    palette.soft,
                  )}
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

export function industryFaqJsonLd(slug: IndustrySlug) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: industriesCopy.industries[slug].faq.items.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };
}

/** The other five pages, as tinted tiles. */
export function OtherIndustries({ current }: { current: IndustrySlug }) {
  const others = INDUSTRY_SLUGS.filter((s) => s !== current);
  return (
    <section aria-labelledby="industry-others-title" className={SECTION}>
      <Heading
        id="industry-others-title"
        slug={current}
        eyebrow={SHARED.othersEyebrow}
        title={SHARED.othersTitle}
        accent={SHARED.othersAccent}
        subtitle={SHARED.othersSubtitle}
        align="center"
      />
      <Reveal
        group
        step={0.05}
        role="list"
        className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-5"
      >
        {others.map((slug) => {
          const Icon = INDUSTRY_ICONS[slug];
          const palette = INDUSTRY_PALETTES[slug];
          const c = industriesCopy.industries[slug];
          return (
            <Reveal key={slug} role="listitem">
              <Link
                href={`/industries/${slug}` as Route}
                className={cn(
                  "group flex h-full flex-col rounded-2xl border border-border bg-linear-to-br p-5 text-foreground transition hover:-translate-y-0.5 hover:shadow-lg focus-visible:ring-2 focus-visible:outline-none dark:from-white/[0.03] dark:to-transparent",
                  palette.wash,
                  palette.ring,
                )}
              >
                <span className={cn("grid size-10 place-items-center rounded-xl", palette.tile)}>
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <span className="mt-4 font-display text-[17px] leading-6 font-bold">{c.name}</span>
                <span className="mt-1 flex-1 text-[13px] leading-5 text-text-secondary">
                  {c.short}
                </span>
                <ArrowUpRight
                  className={cn(
                    "mt-3 size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5",
                    palette.text,
                  )}
                  aria-hidden="true"
                />
              </Link>
            </Reveal>
          );
        })}
      </Reveal>
      <Reveal className="mt-6 text-center">
        <Link
          href="/industries"
          className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-foreground underline-offset-4 hover:underline"
        >
          {SHARED.othersAll}
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </Reveal>
    </section>
  );
}
