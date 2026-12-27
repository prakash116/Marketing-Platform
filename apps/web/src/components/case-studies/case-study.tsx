import {
  ArrowRight,
  BookOpen,
  Clock,
  Eye,
  FileText,
  MapPin,
  MessageCircle,
  Phone,
  ScrollText,
} from "lucide-react";
import Link from "next/link";

import { AccentTitle } from "@/components/landing/accent-title";
import { Reveal } from "@/components/motion/reveal";
import { asRoute } from "@/components/site-header/nav-config";
import { cn } from "@/lib/utils";

import { CASE_SLUGS, type CaseArtefactKind, type CaseSlug, caseStudiesCopy as copy } from "./copy";

import type { LucideIcon } from "lucide-react";

const S = copy.shared;

/** One ink colour per example, so the three notebooks look like three notebooks. */
const INK: Record<CaseSlug, { bg: string; text: string; border: string; soft: string }> = {
  "sharma-sweets": {
    bg: "bg-orange-700",
    text: "text-orange-700 dark:text-orange-300",
    border: "border-orange-600/30",
    soft: "bg-orange-50 dark:bg-orange-400/10",
  },
  "verma-family-salon": {
    bg: "bg-rose-700",
    text: "text-rose-700 dark:text-rose-300",
    border: "border-rose-600/30",
    soft: "bg-rose-50 dark:bg-rose-400/10",
  },
  "anand-tutorials": {
    bg: "bg-emerald-700",
    text: "text-emerald-700 dark:text-emerald-300",
    border: "border-emerald-600/30",
    soft: "bg-emerald-50 dark:bg-emerald-400/10",
  },
};

const ARTEFACT_ICON: Record<CaseArtefactKind, LucideIcon> = {
  whatsapp: MessageCircle,
  post: Eye,
  reply: Phone,
  brief: FileText,
  ad: ScrollText,
};

export function caseStudyJsonLd(slug: CaseSlug, origin: string) {
  const s = copy.studies[slug];
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: s.title,
    description: s.metaDescription,
    url: `${origin}/case-studies/${slug}`,
    about: `${s.trade}, ${s.city}`,
    isAccessibleForFree: true,
    // Signals, in the data too, that this is an illustration and not a client's record.
    creativeWorkStatus: "Illustrative example",
  };
}

export function caseIndexJsonLd(origin: string) {
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: copy.index.metaTitle,
    description: copy.index.metaDescription,
    url: `${origin}/case-studies`,
    mainEntity: {
      "@type": "ItemList",
      itemListElement: CASE_SLUGS.map((slug, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: copy.studies[slug].title,
        url: `${origin}/case-studies/${slug}`,
      })),
    },
  };
}

/** The honesty banner. On every example, above the fold, not in a footnote. */
function ExampleBanner({ slug }: { slug: CaseSlug }) {
  const ink = INK[slug];
  return (
    <p
      className={cn(
        "flex items-start gap-3 rounded-2xl border px-4 py-3 text-[14px] leading-6",
        ink.border,
        ink.soft,
      )}
    >
      <span
        className={cn(
          "mt-0.5 inline-flex h-6 shrink-0 items-center rounded-md px-2 text-[11px] font-bold tracking-wider text-white uppercase",
          ink.bg,
        )}
      >
        {S.exampleBadge}
      </span>
      <span className="text-foreground">{S.exampleNote}</span>
    </p>
  );
}

/**
 * A field notebook: a wide margin on the left holds the dates and section
 * labels, the text runs down the right. The artefacts sit in the text like
 * things pasted into the notebook.
 */
export function CaseStudyPage({ slug }: { slug: CaseSlug }) {
  const s = copy.studies[slug];
  const ink = INK[slug];
  const next = CASE_SLUGS[(CASE_SLUGS.indexOf(slug) + 1) % CASE_SLUGS.length] ?? slug;

  return (
    <article className="mx-auto max-w-400 px-4 pt-10 lg:w-[92%] lg:px-0 lg:pt-16">
      <header className="max-w-3xl">
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] font-semibold text-text-secondary">
          <span className={cn("inline-flex items-center gap-1.5", ink.text)}>
            <BookOpen className="size-3.5" aria-hidden="true" />
            {s.trade}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="size-3.5" aria-hidden="true" />
            {s.city}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Clock className="size-3.5" aria-hidden="true" />
            {S.readTime(s.readMinutes)}
          </span>
        </p>
        <h1 className="mt-4 font-display text-[36px] leading-[1.08] font-extrabold tracking-[-0.03em] text-balance text-foreground sm:text-[48px] lg:text-[56px]">
          <AccentTitle text={s.title} accent={s.accent} />
        </h1>
        <p className="mt-5 text-[17px] leading-8 text-text-secondary">{s.lede}</p>
        <div className="mt-6">
          <ExampleBanner slug={slug} />
        </div>
        <ul className="mt-5 flex flex-wrap gap-2" aria-label={S.sections.plan}>
          {s.channels.map((c) => (
            <li
              key={c}
              className="rounded-pill border border-border bg-card px-3 py-1 text-[13px] font-semibold text-text-secondary"
            >
              {c}
            </li>
          ))}
          <li className="rounded-pill border border-border bg-card px-3 py-1 text-[13px] text-muted-foreground">
            {s.season}
          </li>
        </ul>
      </header>

      <div className="mt-14 grid gap-12 lg:grid-cols-[11rem_minmax(0,46rem)] lg:gap-16">
        <Margin label={S.sections.shop} ink={ink} />
        <Reveal className="flex flex-col gap-4 text-[16.5px] leading-8 text-foreground">
          {s.shop.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </Reveal>

        <Margin label={S.sections.brief} ink={ink} />
        <Reveal>
          <ol className="flex flex-col gap-3">
            {s.brief.map((b, i) => (
              <li key={b} className="flex gap-4 text-[16.5px] leading-8 text-foreground">
                <span className={cn("font-display text-[22px] font-extrabold", ink.text)}>
                  {i + 1}
                </span>
                {b}
              </li>
            ))}
          </ol>
        </Reveal>

        <Margin label={S.sections.plan} ink={ink} />
        <Reveal
          group
          step={0.08}
          role="list"
          className="relative flex flex-col gap-8 border-l border-border pl-8"
        >
          {s.weeks.map((w, i) => (
            <Reveal key={w.title} role="listitem" className="relative">
              <span
                aria-hidden="true"
                className={cn(
                  "absolute top-1.5 -left-[2.3rem] size-3 rounded-full ring-4 ring-background",
                  ink.bg,
                )}
              />
              <p
                className={cn(
                  "font-mono text-[12px] font-semibold tracking-wider uppercase",
                  ink.text,
                )}
              >
                {S.weekLabel(i + 1)}
              </p>
              <h2 className="mt-1 font-display text-[22px] leading-7 font-extrabold text-foreground">
                {w.title}
              </h2>
              <ul className="mt-3 flex flex-col gap-2">
                {w.items.map((item) => (
                  <li
                    key={item}
                    className="flex gap-2.5 text-[15.5px] leading-7 text-text-secondary"
                  >
                    <span
                      aria-hidden="true"
                      className="mt-3 size-1.5 shrink-0 rounded-full bg-border-strong"
                    />
                    {item}
                  </li>
                ))}
              </ul>
            </Reveal>
          ))}
        </Reveal>

        <Margin label={S.sections.artefacts} ink={ink} />
        <Reveal group step={0.08} className="grid gap-5 sm:grid-cols-2">
          {s.artefacts.map((a) => (
            <Artefact key={a.label} kind={a.kind} label={a.label} body={a.body} ink={ink} />
          ))}
        </Reveal>

        <Margin label={S.sections.watch} ink={ink} />
        <Reveal>
          <figure className="overflow-hidden rounded-2xl border border-border">
            <table className="w-full text-left text-[15px]">
              <tbody className="divide-y divide-border">
                {s.watch.map((row) => (
                  <tr key={row.label} className="bg-card">
                    <th scope="row" className="px-4 py-3 font-semibold text-foreground">
                      {row.label}
                    </th>
                    <td className="px-4 py-3 text-text-secondary">
                      {row.sample}
                      <span className="ml-2 rounded-md bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-amber-900 uppercase dark:bg-amber-400/15 dark:text-amber-200">
                        {S.sampleBadge}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <figcaption className="sr-only">{S.exampleNote}</figcaption>
          </figure>
        </Reveal>

        <Margin label={S.sections.honest} ink={ink} />
        <Reveal className="flex flex-col gap-3">
          {s.honest.map((h) => (
            <p
              key={h}
              className="border-l-2 border-border pl-4 text-[15.5px] leading-7 text-text-secondary"
            >
              {h}
            </p>
          ))}
        </Reveal>
      </div>

      <footer className="mt-16 flex flex-col gap-4 border-t border-border pt-8 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-x-6 gap-y-2 text-[15px] font-semibold">
          <Link
            href={asRoute("/case-studies")}
            className="text-text-secondary hover:text-foreground"
          >
            {S.allLabel}
          </Link>
          <Link
            href={asRoute(`/case-studies/${next}`)}
            className={cn("inline-flex items-center gap-1.5", ink.text)}
          >
            {S.nextLabel}: {copy.studies[next].name}
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
        <Link
          href={asRoute(S.demoHref)}
          className="inline-flex h-11 items-center gap-2 rounded-pill bg-foreground px-5 text-[14px] font-semibold text-background transition hover:-translate-y-px"
        >
          {S.demoCta}
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </footer>
    </article>
  );
}

function Margin({ label, ink }: { label: string; ink: (typeof INK)[CaseSlug] }) {
  return (
    <div className="lg:sticky lg:top-28 lg:self-start">
      <p
        className={cn("font-mono text-[12px] font-semibold tracking-[0.14em] uppercase", ink.text)}
      >
        {label}
      </p>
    </div>
  );
}

function Artefact({
  kind,
  label,
  body,
  ink,
}: {
  kind: CaseArtefactKind;
  label: string;
  body: string;
  ink: (typeof INK)[CaseSlug];
}) {
  const Icon = ARTEFACT_ICON[kind];
  return (
    <figure className="flex flex-col gap-2">
      <figcaption className="flex items-center justify-between text-[12px] font-semibold text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <Icon className="size-3.5" aria-hidden="true" />
          {label}
        </span>
        <span className="rounded-md bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-amber-900 uppercase dark:bg-amber-400/15 dark:text-amber-200">
          {S.sampleBadge}
        </span>
      </figcaption>
      <div
        className={cn(
          "rounded-2xl px-4 py-3 text-[14.5px] leading-6 whitespace-pre-wrap text-foreground",
          kind === "whatsapp"
            ? "rounded-tl-sm bg-[#e7fbe1] dark:bg-emerald-400/10"
            : kind === "ad"
              ? "border border-border bg-card"
              : ink.soft,
        )}
      >
        {body}
      </div>
    </figure>
  );
}

/** Index: three tall notebook covers, one per example. */
export function CaseIndexHero() {
  const h = copy.index.hero;
  return (
    <section className="mx-auto max-w-400 px-4 pt-10 lg:w-[92%] lg:px-0 lg:pt-16">
      <div className="max-w-3xl">
        <span className="inline-flex h-8 items-center gap-2 rounded-pill border border-border bg-card px-3.5 text-[11px] font-bold tracking-[0.14em] text-text-secondary uppercase">
          <BookOpen className="size-3.5" aria-hidden="true" />
          {h.eyebrow}
        </span>
        <h1 className="mt-5 font-display text-[38px] leading-[1.05] font-extrabold tracking-[-0.03em] text-balance text-foreground sm:text-[52px] lg:text-[58px]">
          <AccentTitle text={h.title} accent={h.accent} />
        </h1>
        <p className="mt-6 text-[16px] leading-7 text-text-secondary sm:text-[17px] sm:leading-8">
          {h.intro}
        </p>
      </div>
    </section>
  );
}

export function CaseIndexGrid() {
  return (
    <section
      aria-label={copy.index.gridLabel}
      className="mx-auto max-w-400 px-4 pt-12 lg:w-[92%] lg:px-0"
    >
      <Reveal group step={0.1} className="grid gap-6 md:grid-cols-3">
        {CASE_SLUGS.map((slug, i) => {
          const s = copy.studies[slug];
          const ink = INK[slug];
          return (
            <Reveal key={slug} variant="scale">
              <Link
                href={asRoute(`/case-studies/${slug}`)}
                className="group flex h-full flex-col overflow-hidden rounded-3xl border border-border bg-card transition hover:-translate-y-1 hover:shadow-[0_30px_50px_-30px_rgb(15_23_42/0.45)] focus-visible:ring-2 focus-visible:ring-accent-600 focus-visible:outline-none"
              >
                <div className={cn("relative flex h-40 items-end p-5 text-white", ink.bg)}>
                  <span className="absolute top-4 left-5 rounded-md bg-white/20 px-2 py-0.5 text-[10px] font-bold tracking-wider uppercase backdrop-blur-sm">
                    {S.exampleBadge}
                  </span>
                  <span className="font-display text-[64px] leading-none font-extrabold text-white/30">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-6">
                  <p className="text-[12px] font-semibold tracking-wider text-text-secondary uppercase">
                    {s.trade} · {s.city}
                  </p>
                  <h2 className="mt-2 font-display text-[22px] leading-7 font-extrabold text-foreground">
                    {s.title}
                  </h2>
                  <p className="mt-3 flex-1 text-[14.5px] leading-6 text-text-secondary">
                    {s.lede}
                  </p>
                  <p
                    className={cn(
                      "mt-5 inline-flex items-center gap-1.5 text-[14px] font-semibold",
                      ink.text,
                    )}
                  >
                    {copy.index.open}
                    <ArrowRight
                      className="size-4 transition-transform group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </p>
                </div>
              </Link>
            </Reveal>
          );
        })}
      </Reveal>
    </section>
  );
}
