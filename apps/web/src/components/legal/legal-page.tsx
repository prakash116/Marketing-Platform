import { ArrowRight, FileText, Scale, ShieldCheck, Wallet } from "lucide-react";
import Link from "next/link";

import { AccentTitle } from "@/components/landing/accent-title";
import { asRoute } from "@/components/site-header/nav-config";
import { cn } from "@/lib/utils";

import { LEGAL_SLUGS, type LegalSlug, legalCopy as copy } from "./copy";

import type { LucideIcon } from "lucide-react";

const S = copy.shared;

const ICON: Record<LegalSlug, LucideIcon> = { terms: Scale, privacy: ShieldCheck, refunds: Wallet };
const TONE: Record<LegalSlug, string> = {
  terms: "text-indigo-700 dark:text-indigo-300",
  privacy: "text-sky-700 dark:text-sky-300",
  refunds: "text-emerald-700 dark:text-emerald-300",
};

export function legalJsonLd(slug: LegalSlug, origin: string) {
  const d = copy.docs[slug];
  return {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: d.metaTitle,
    description: d.metaDescription,
    url: `${origin}/${slug}`,
    isAccessibleForFree: true,
    creativeWorkStatus: "Draft",
  };
}

function sectionId(slug: LegalSlug, i: number) {
  return `${slug}-s${i + 1}`;
}

/** Shared by the three pages: the draft banner, the head, a contents rail and numbered sections. Each page adds its own opening object. */
export function LegalPage({ slug }: { slug: LegalSlug }) {
  const d = copy.docs[slug];
  const Icon = ICON[slug];
  const others = LEGAL_SLUGS.filter((s) => s !== slug);
  return (
    <article className="mx-auto max-w-400 px-4 pt-10 lg:w-[92%] lg:px-0 lg:pt-16">
      <p
        role="note"
        className="flex items-start gap-3 rounded-2xl border border-amber-700/30 bg-amber-50 px-4 py-3 text-[14px] leading-6 text-amber-950 dark:border-amber-400/30 dark:bg-amber-400/10 dark:text-amber-100"
      >
        <span className="mt-0.5 inline-flex h-6 shrink-0 items-center rounded-md bg-amber-700 px-2 text-[11px] font-bold tracking-wider text-white uppercase">
          {S.draftBadge}
        </span>
        <span>{S.draftNote}</span>
      </p>

      <header className="mt-10 max-w-3xl">
        <p
          className={cn(
            "inline-flex items-center gap-2 text-[12px] font-bold tracking-wider uppercase",
            TONE[slug],
          )}
        >
          <Icon className="size-4" aria-hidden="true" />
          {S.effective} {S.effectiveDate} · {S.readTime(d.readMinutes)}
        </p>
        <h1 className="mt-4 font-display text-[36px] leading-[1.08] font-extrabold tracking-[-0.03em] text-balance text-foreground sm:text-[48px] lg:text-[54px]">
          <AccentTitle text={d.title} accent={d.accent} />
        </h1>
        <p className="mt-5 text-[17px] leading-8 text-text-secondary">{d.lede}</p>
        <dl className="mt-6 grid gap-x-8 gap-y-2 text-[14px] sm:grid-cols-2">
          <div>
            <dt className="font-semibold text-foreground">{S.company}</dt>
            <dd className="text-text-secondary">{S.address}</dd>
          </div>
          <div>
            <dt className="font-semibold text-foreground">{S.lastLabel}</dt>
            <dd className="text-text-secondary">{S.grievance}</dd>
          </div>
        </dl>
      </header>

      <div className="mt-12">
        {slug === "terms" ? null : slug === "privacy" ? (
          <Grid head={copy.docs.privacy.table.head} rows={copy.docs.privacy.table.rows} />
        ) : (
          <Grid head={copy.docs.refunds.matrix.head} rows={copy.docs.refunds.matrix.rows} />
        )}
      </div>

      <div className="mt-12 grid gap-12 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-16">
        <nav aria-label={S.tocLabel} className="lg:sticky lg:top-28 lg:self-start">
          <p className="text-[12px] font-bold tracking-wider text-muted-foreground uppercase">
            {S.tocLabel}
          </p>
          <ol className="mt-3 flex flex-col gap-1.5 border-l border-border">
            {d.sections.map((s, i) => (
              <li key={s.heading}>
                <a
                  href={`#${sectionId(slug, i)}`}
                  className="-ml-px block border-l-2 border-transparent pl-4 text-[13.5px] leading-6 text-text-secondary hover:border-foreground hover:text-foreground"
                >
                  {s.heading}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div
          className={cn(
            "min-w-0",
            slug === "terms" && "grid gap-10 xl:grid-cols-[minmax(0,1fr)_16rem]",
          )}
        >
          <div className="max-w-2xl">
            {d.sections.map((s, i) => (
              <section
                key={s.heading}
                aria-labelledby={sectionId(slug, i)}
                className={cn(i > 0 && "mt-10")}
              >
                <h2
                  id={sectionId(slug, i)}
                  className="scroll-mt-28 font-display text-[22px] leading-7 font-extrabold tracking-[-0.02em] text-foreground"
                >
                  {s.heading}
                </h2>
                {s.paragraphs.map((p) => (
                  <p key={p} className="mt-4 text-[16px] leading-7 text-foreground/90">
                    {p}
                  </p>
                ))}
              </section>
            ))}
            <p className="mt-12 border-t border-border pt-6 text-[15px] leading-7 text-text-secondary">
              {S.contactBody}{" "}
              <Link
                href={asRoute(S.helpHref)}
                className={cn("font-semibold underline-offset-4 hover:underline", TONE[slug])}
              >
                {S.helpLabel}
              </Link>
            </p>
          </div>
          {slug === "terms" ? <PlainWords /> : null}
        </div>
      </div>

      <footer className="mt-16 border-t border-border pt-8">
        <p className="text-[12px] font-bold tracking-wider text-muted-foreground uppercase">
          {S.otherDocs}
        </p>
        <ul className="mt-3 flex flex-wrap gap-x-8 gap-y-2">
          {others.map((o) => {
            const OIcon = ICON[o];
            return (
              <li key={o}>
                <Link
                  href={asRoute(`/${o}`)}
                  className={cn(
                    "inline-flex items-center gap-2 text-[15px] font-semibold hover:underline hover:underline-offset-4",
                    TONE[o],
                  )}
                >
                  <OIcon className="size-4" aria-hidden="true" />
                  {copy.docs[o].title}
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </li>
            );
          })}
        </ul>
      </footer>
    </article>
  );
}

/** Terms only: the deal in seven plain sentences, pinned beside the legal text. */
function PlainWords() {
  return (
    <aside
      aria-label={copy.shared.plainLabel}
      className="h-fit rounded-2xl border border-indigo-700/20 bg-indigo-50 p-5 xl:sticky xl:top-28 dark:border-indigo-400/20 dark:bg-indigo-400/10"
    >
      <p className="inline-flex items-center gap-2 text-[12px] font-bold tracking-wider text-indigo-900 uppercase dark:text-indigo-200">
        <FileText className="size-3.5" aria-hidden="true" />
        {copy.shared.plainLabel}
      </p>
      <ol className="mt-3 flex flex-col gap-3">
        {copy.docs.terms.plain.map((line, i) => (
          <li key={line} className="flex gap-3 text-[14px] leading-6 text-foreground">
            <span className="font-display text-[16px] font-extrabold text-indigo-700 dark:text-indigo-300">
              {i + 1}
            </span>
            {line}
          </li>
        ))}
      </ol>
    </aside>
  );
}

/** Privacy's data table and refunds' escrow matrix share one three-column grid. */
function Grid({ head, rows }: { head: readonly string[]; rows: readonly (readonly string[])[] }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-border">
      <table className="w-full min-w-[40rem] text-left text-[14.5px]">
        <thead className="bg-muted/60">
          <tr>
            {head.map((h) => (
              <th
                key={h}
                scope="col"
                className="px-4 py-3 text-[12px] font-bold tracking-wider text-muted-foreground uppercase"
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border bg-card">
          {rows.map((r) => (
            <tr key={r[0]}>
              <th scope="row" className="px-4 py-3 align-top font-semibold text-foreground">
                {r[0]}
              </th>
              <td className="px-4 py-3 align-top text-text-secondary">{r[1]}</td>
              <td className="px-4 py-3 align-top text-text-secondary">{r[2]}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
