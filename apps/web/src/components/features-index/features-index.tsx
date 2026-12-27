import {
  ArrowRight,
  CalendarDays,
  ChartColumn,
  Check,
  LayoutGrid,
  MapPin,
  Megaphone,
  MessageCircle,
  Users,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { AccentTitle } from "@/components/landing/accent-title";
import { Reveal } from "@/components/motion/reveal";
import { asRoute } from "@/components/site-header/nav-config";
import { cn } from "@/lib/utils";

import { type FeatureIndexRow, featuresIndexCopy as copy } from "./copy";

import type { LucideIcon } from "lucide-react";

const ICONS: Record<FeatureIndexRow["id"], LucideIcon> = {
  whatsapp: MessageCircle,
  social: CalendarDays,
  ads: Megaphone,
  creators: Users,
  seo: MapPin,
  reports: ChartColumn,
};

/** One accent per row, so the page reads as six different things, not one list. */
const TONES: Record<
  FeatureIndexRow["id"],
  { chip: string; ring: string; check: string; wash: string }
> = {
  whatsapp: {
    chip: "bg-emerald-50 text-emerald-900 border-emerald-700/20 dark:bg-emerald-400/10 dark:text-emerald-200 dark:border-emerald-400/20",
    ring: "ring-emerald-500/30",
    check: "text-emerald-600 dark:text-emerald-300",
    wash: "from-emerald-50 dark:from-emerald-400/[0.06]",
  },
  social: {
    chip: "bg-pink-50 text-pink-900 border-pink-700/20 dark:bg-pink-400/10 dark:text-pink-200 dark:border-pink-400/20",
    ring: "ring-pink-500/30",
    check: "text-pink-600 dark:text-pink-300",
    wash: "from-pink-50 dark:from-pink-400/[0.06]",
  },
  ads: {
    chip: "bg-sky-50 text-sky-900 border-sky-700/20 dark:bg-sky-400/10 dark:text-sky-200 dark:border-sky-400/20",
    ring: "ring-sky-500/30",
    check: "text-sky-600 dark:text-sky-300",
    wash: "from-sky-50 dark:from-sky-400/[0.06]",
  },
  creators: {
    chip: "bg-violet-50 text-violet-900 border-violet-700/20 dark:bg-violet-400/10 dark:text-violet-200 dark:border-violet-400/20",
    ring: "ring-violet-500/30",
    check: "text-violet-600 dark:text-violet-300",
    wash: "from-violet-50 dark:from-violet-400/[0.06]",
  },
  seo: {
    chip: "bg-amber-50 text-amber-900 border-amber-700/20 dark:bg-amber-400/10 dark:text-amber-200 dark:border-amber-400/20",
    ring: "ring-amber-500/30",
    check: "text-amber-600 dark:text-amber-300",
    wash: "from-amber-50 dark:from-amber-400/[0.06]",
  },
  reports: {
    chip: "bg-slate-100 text-slate-900 border-slate-700/20 dark:bg-white/10 dark:text-slate-200 dark:border-white/20",
    ring: "ring-slate-500/30",
    check: "text-slate-600 dark:text-slate-300",
    wash: "from-slate-100 dark:from-white/[0.06]",
  },
};

/** ItemList of the six feature pages. */
export function featuresIndexJsonLd(origin: string) {
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: copy.metaTitle,
    description: copy.metaDescription,
    url: `${origin}/features`,
    mainEntity: {
      "@type": "ItemList",
      itemListElement: copy.features.map((f, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: f.eyebrow,
        url: `${origin}${f.href}`,
      })),
    },
  };
}

/**
 * The index reads like a switchboard: a short title, then a 2×3 board of
 * labelled switches that jump down the page, then one wide row per feature
 * with its photograph, alternating sides so the eye zigzags down.
 */
export function FeaturesIndexHero() {
  return (
    <section className="relative isolate overflow-hidden px-4 pt-10 pb-10 lg:px-0 lg:pt-16 lg:pb-14">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute inset-0 bg-linear-to-b from-accent-50/80 via-background to-background dark:from-accent-400/[0.06] dark:via-background dark:to-background" />
        <div className="absolute inset-0 bg-dot-grid mask-[radial-gradient(ellipse_at_50%_0%,black_10%,transparent_60%)] text-accent-900/[0.08] dark:text-white/[0.06]" />
      </div>
      <div className="mx-auto max-w-400 lg:w-[92%]">
        <div className="max-w-3xl">
          <span className="inline-flex h-8 items-center gap-2 rounded-pill border border-accent-700/20 bg-accent-50 px-3.5 text-[11px] font-bold tracking-[0.14em] text-accent-900 uppercase dark:border-accent-400/20 dark:bg-accent-400/10 dark:text-accent-200">
            <LayoutGrid className="size-3.5" aria-hidden="true" />
            {copy.hero.eyebrow}
          </span>
          <h1 className="mt-5 font-display text-[38px] leading-[1.05] font-extrabold tracking-[-0.03em] text-balance text-foreground sm:text-[52px] lg:text-[60px]">
            <AccentTitle text={copy.hero.title} accent={copy.hero.accent} />
          </h1>
          <p className="mt-6 max-w-2xl text-[16px] leading-7 text-text-secondary sm:text-[17px] sm:leading-8">
            {copy.hero.intro}
          </p>
        </div>

        <nav aria-label={copy.hero.jumpLabel} className="mt-10">
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {copy.features.map((f, i) => {
              const Icon = ICONS[f.id];
              return (
                <li key={f.id}>
                  <a
                    href={`#feature-${f.id}`}
                    className={cn(
                      "group flex h-full flex-col gap-3 rounded-2xl border border-border bg-card p-4 transition hover:-translate-y-0.5 hover:shadow-[0_18px_30px_-20px_rgb(15_23_42/0.4)] focus-visible:ring-2 focus-visible:ring-accent-600 focus-visible:outline-none",
                    )}
                  >
                    <span
                      className={cn(
                        "inline-flex size-9 items-center justify-center rounded-xl border",
                        TONES[f.id].chip,
                      )}
                    >
                      <Icon className="size-4" aria-hidden="true" />
                    </span>
                    <span className="font-mono text-[11px] text-muted-foreground">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="text-[14px] leading-5 font-semibold text-foreground">
                      {f.eyebrow}
                    </span>
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </section>
  );
}

export function FeatureRows() {
  return (
    <div className="mx-auto flex max-w-400 flex-col gap-6 px-4 pt-6 lg:w-[92%] lg:gap-10 lg:px-0">
      {copy.features.map((f, i) => (
        <FeatureRow key={f.id} feature={f} flip={i % 2 === 1} index={i} />
      ))}
    </div>
  );
}

function FeatureRow({
  feature: f,
  flip,
  index,
}: {
  feature: FeatureIndexRow;
  flip: boolean;
  index: number;
}) {
  const Icon = ICONS[f.id];
  const tone = TONES[f.id];
  return (
    <Reveal
      variant="scale"
      id={`feature-${f.id}`}
      className={cn(
        "scroll-mt-24 overflow-hidden rounded-3xl bg-linear-to-br via-card to-card ring-1 ring-border",
        tone.wash,
      )}
    >
      <article
        aria-labelledby={`feature-${f.id}-title`}
        className={cn(
          "grid items-center gap-8 p-6 sm:p-8 lg:grid-cols-2 lg:gap-12 lg:p-10",
          flip && "lg:[&>*:first-child]:order-2",
        )}
      >
        <div className="relative aspect-[4/3] overflow-hidden rounded-2xl ring-1 ring-black/5 dark:ring-white/10">
          <Image
            src={f.image.src}
            alt={f.image.alt}
            fill
            sizes="(min-width: 1024px) 45vw, 100vw"
            className="object-cover"
            preload={index === 0}
          />
        </div>
        <div>
          <p
            className={cn(
              "inline-flex items-center gap-2 rounded-pill border px-3 py-1 text-[12px] font-bold tracking-wider uppercase",
              tone.chip,
            )}
          >
            <Icon className="size-3.5" aria-hidden="true" />
            {f.eyebrow}
          </p>
          <h2
            id={`feature-${f.id}-title`}
            className="mt-4 font-display text-[28px] leading-9 font-extrabold tracking-[-0.02em] text-balance text-foreground sm:text-[36px] sm:leading-[44px]"
          >
            <AccentTitle text={f.title} accent={f.accent} />
          </h2>
          <p className="mt-4 text-[15.5px] leading-7 text-text-secondary">{f.summary}</p>
          <p className="mt-6 text-[12px] font-bold tracking-wider text-muted-foreground uppercase">
            {copy.rowLabels.runs}
          </p>
          <ul className="mt-2 flex flex-col gap-2">
            {f.runs.map((item) => (
              <li
                key={item}
                className="flex items-start gap-2.5 text-[15px] leading-6 text-foreground"
              >
                <Check className={cn("mt-1 size-4 shrink-0", tone.check)} aria-hidden="true" />
                {item}
              </li>
            ))}
          </ul>
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
            <Link
              href={asRoute(f.href)}
              className="group inline-flex h-11 items-center gap-2 rounded-pill bg-foreground px-5 text-[14px] font-semibold text-background transition hover:-translate-y-px focus-visible:ring-2 focus-visible:ring-accent-600 focus-visible:ring-offset-2 focus-visible:outline-none"
            >
              {copy.rowLabels.open}
              <ArrowRight
                className="size-4 transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
            <p className="text-[13px] text-muted-foreground">
              <span className="font-semibold text-text-secondary">{copy.rowLabels.madeFor}: </span>
              {f.madeFor.join(" · ")}
            </p>
          </div>
        </div>
      </article>
    </Reveal>
  );
}

/** Four columns, one per week, as a drawn and labelled sample. */
export function MonthStrip() {
  const m = copy.month;
  return (
    <section
      aria-labelledby="features-month-title"
      className="mx-auto max-w-400 px-4 pt-20 lg:w-[92%] lg:px-0 lg:pt-28"
    >
      <Reveal className="max-w-2xl">
        <p className="inline-flex items-center gap-2 rounded-pill border border-accent-700/20 bg-accent-50 px-3 py-1 text-[12px] font-bold tracking-wider text-accent-900 uppercase dark:border-accent-400/20 dark:bg-accent-400/10 dark:text-accent-200">
          <CalendarDays className="size-3.5" aria-hidden="true" />
          {m.eyebrow}
        </p>
        <h2
          id="features-month-title"
          className="mt-4 font-display text-[30px] leading-9 font-extrabold tracking-[-0.02em] text-foreground sm:text-[40px] sm:leading-[48px]"
        >
          <AccentTitle text={m.title} accent={m.accent} />
        </h2>
        <p className="mt-4 text-[16px] leading-7 text-text-secondary">{m.subtitle}</p>
      </Reveal>
      <figure className="mt-10">
        <Reveal
          group
          step={0.08}
          className="grid gap-px overflow-hidden rounded-2xl bg-border ring-1 ring-border sm:grid-cols-2 lg:grid-cols-4"
        >
          {m.weeks.map((week, i) => (
            <Reveal key={week.label} className="bg-card p-5">
              <p className="flex items-center justify-between">
                <span className="font-display text-[15px] font-bold text-foreground">
                  {week.label}
                </span>
                {i === 0 ? (
                  <span className="rounded-md bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-amber-900 uppercase dark:bg-amber-400/15 dark:text-amber-200">
                    {m.sampleBadge}
                  </span>
                ) : null}
              </p>
              <ul className="mt-3 flex flex-col gap-2">
                {week.items.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2 text-[14px] leading-6 text-text-secondary"
                  >
                    <span
                      aria-hidden="true"
                      className="mt-2.5 size-1.5 shrink-0 rounded-full bg-accent-500"
                    />
                    {item}
                  </li>
                ))}
              </ul>
            </Reveal>
          ))}
        </Reveal>
        <figcaption className="sr-only">{m.subtitle}</figcaption>
      </figure>
    </section>
  );
}
