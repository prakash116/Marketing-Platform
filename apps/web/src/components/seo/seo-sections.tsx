import { ArrowRight, Check, MapPin, Plus, Quote, Search, ShieldCheck, Star, X } from "lucide-react";
import Image from "next/image";

import { AccentTitle } from "@/components/landing/accent-title";
import { Reveal } from "@/components/motion/reveal";
import { cn } from "@/lib/utils";

import { seoCopy as copy } from "./copy";

import type { LucideIcon } from "lucide-react";

/** Shared section heading. Left-aligned here, unlike the centred feature pages. */
function Heading({
  id,
  eyebrow,
  title,
  accent,
  subtitle,
  icon: Icon,
  align = "center",
}: {
  id: string;
  eyebrow: string;
  title: string;
  accent: string;
  subtitle?: string;
  icon: LucideIcon;
  align?: "center" | "left";
}) {
  return (
    <Reveal className={cn("max-w-2xl", align === "center" ? "mx-auto text-center" : "")}>
      <p className="inline-flex items-center gap-2 rounded-pill border border-emerald-600/20 bg-emerald-50 px-3 py-1 text-[12px] font-bold tracking-wider text-emerald-800 uppercase dark:border-emerald-400/20 dark:bg-emerald-400/10 dark:text-emerald-300">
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
 * The audit, as the sheet it really is: what we found on the left, what it becomes
 * on the right. Six rows is enough to make the point without reading like a contract.
 */
export function AuditSection() {
  return (
    <section
      aria-labelledby="seo-audit-title"
      className="mx-auto max-w-400 px-4 pt-20 lg:w-[92%] lg:px-0 lg:pt-28"
    >
      <Heading
        id="seo-audit-title"
        eyebrow={copy.audit.eyebrow}
        title={copy.audit.title}
        accent={copy.audit.accent}
        subtitle={copy.audit.subtitle}
        icon={Search}
        align="left"
      />

      <Reveal className="mt-10 overflow-hidden rounded-3xl border border-border bg-card shadow-[0_24px_50px_-34px_rgb(15_23_42/0.5)]">
        <div className="bg-surface-muted grid grid-cols-2 border-b border-border">
          <p className="px-5 py-3 text-[11px] font-bold tracking-[0.12em] text-rose-700 uppercase dark:text-rose-300">
            {copy.audit.foundLabel}
          </p>
          <p className="border-l border-border px-5 py-3 text-[11px] font-bold tracking-[0.12em] text-emerald-800 uppercase dark:text-emerald-300">
            {copy.audit.fixedLabel}
          </p>
        </div>

        <Reveal group step={0.06} role="list">
          {copy.audit.rows.map((row, index) => (
            <Reveal
              key={row.found}
              role="listitem"
              className={cn(
                "grid grid-cols-2 items-stretch",
                index > 0 ? "border-t border-border" : "",
              )}
            >
              <p className="flex items-start gap-2.5 px-5 py-4 text-[14.5px] leading-6 text-text-secondary">
                <span
                  aria-hidden="true"
                  className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300"
                >
                  <X className="size-3" />
                </span>
                {row.found}
              </p>
              <p className="flex items-start gap-2.5 border-l border-border bg-emerald-50/40 px-5 py-4 text-[14.5px] leading-6 font-medium text-foreground dark:bg-emerald-400/[0.06]">
                <span
                  aria-hidden="true"
                  className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300"
                >
                  <Check className="size-3" />
                </span>
                {row.fixed}
              </p>
            </Reveal>
          ))}
        </Reveal>
      </Reveal>
    </section>
  );
}

/**
 * The five areas of work as an alternating list rather than a card grid: each one
 * gets a full line to itself, with the moving parts named on the right.
 */
export function WorkSection() {
  return (
    <section
      aria-labelledby="seo-work-title"
      className="mx-auto max-w-400 px-4 pt-20 lg:w-[92%] lg:px-0 lg:pt-28"
    >
      <Heading
        id="seo-work-title"
        eyebrow={copy.work.eyebrow}
        title={copy.work.title}
        accent={copy.work.accent}
        subtitle={copy.work.subtitle}
        icon={MapPin}
        align="left"
      />

      <Reveal group step={0.07} role="list" className="mt-10 flex flex-col">
        {copy.work.items.map((item, index) => (
          <Reveal
            key={item.title}
            role="listitem"
            className="group hover:bg-surface-muted/60 grid gap-3 border-t border-border py-7 transition-colors last:border-b md:grid-cols-[auto_minmax(0,1fr)_minmax(0,16rem)] md:items-start md:gap-8 md:px-4"
          >
            <span
              aria-hidden="true"
              className="font-display text-[13px] font-extrabold tracking-[0.1em] text-emerald-700 tabular-nums dark:text-emerald-400"
            >
              {String(index + 1).padStart(2, "0")}
            </span>
            <div className="min-w-0">
              <h3 className="font-display text-[20px] leading-7 font-extrabold tracking-tight text-foreground sm:text-[22px]">
                {item.title}
              </h3>
              <p className="mt-2 max-w-xl text-[15px] leading-7 text-text-secondary">{item.text}</p>
            </div>
            <p className="text-[13px] leading-6 font-medium text-text-secondary md:text-right">
              {item.detail}
            </p>
          </Reveal>
        ))}
      </Reveal>
    </section>
  );
}

/** Stars as one decorative row plus a single sr-only sentence, never five labels. */
function Stars({ count }: { count: number }) {
  return (
    <>
      <span aria-hidden="true" className="flex gap-0.5">
        {[1, 2, 3, 4, 5].map((index) => (
          <Star
            key={index}
            className={cn(
              "size-3.5",
              index <= count ? "fill-current text-amber-400" : "text-slate-300 dark:text-slate-600",
            )}
          />
        ))}
      </span>
      <span className="sr-only">{copy.reviews.starsLabel(count)}</span>
    </>
  );
}

/**
 * The review feed. The two-star review is in the middle on purpose: a page that
 * only shows five-star reviews is a page nobody believes.
 */
export function ReviewsSection() {
  return (
    <section
      aria-labelledby="seo-reviews-title"
      className="relative isolate overflow-hidden py-20 lg:py-28"
    >
      <div aria-hidden="true" className="bg-surface-muted/70 absolute inset-0 -z-10" />
      <div className="mx-auto max-w-400 px-4 lg:w-[92%] lg:px-0">
        <Heading
          id="seo-reviews-title"
          eyebrow={copy.reviews.eyebrow}
          title={copy.reviews.title}
          accent={copy.reviews.accent}
          subtitle={copy.reviews.subtitle}
          icon={Quote}
        />

        <Reveal group step={0.1} role="list" className="mt-10 grid gap-5 md:grid-cols-3">
          {copy.reviews.items.map((item) => (
            <Reveal
              key={item.author}
              role="listitem"
              className="flex flex-col rounded-3xl border border-border bg-card p-5 shadow-[0_18px_40px_-30px_rgb(15_23_42/0.45)]"
            >
              <div className="flex items-center gap-3">
                <span
                  aria-hidden="true"
                  className="grid size-9 shrink-0 place-items-center rounded-full bg-linear-to-br from-emerald-500 to-teal-600 font-display text-[13px] font-bold text-white"
                >
                  {item.author.slice(0, 1)}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-[14px] font-bold text-foreground">
                    {item.author}
                  </span>
                  <span className="block text-[12px] text-text-secondary">{item.when}</span>
                </span>
              </div>

              <div className="mt-3 flex items-center">
                <Stars count={item.stars} />
              </div>

              <p className="mt-2.5 text-[14.5px] leading-6 text-text-secondary">{item.text}</p>

              <div className="bg-surface-muted mt-4 rounded-2xl p-3.5 ring-1 ring-border">
                <p className="flex items-center gap-1.5 text-[11px] font-bold tracking-[0.1em] text-emerald-800 uppercase dark:text-emerald-300">
                  <ArrowRight aria-hidden="true" className="size-3" />
                  {copy.reviews.replyLabel}
                </p>
                <p className="mt-1.5 text-[14px] leading-6 text-foreground">{item.reply}</p>
              </div>
            </Reveal>
          ))}
        </Reveal>

        <Reveal className="mt-8 flex justify-center">
          <p className="inline-flex max-w-2xl items-start gap-3 rounded-2xl border border-emerald-600/20 bg-emerald-50 px-4 py-3 text-[14px] leading-6 text-emerald-900 dark:border-emerald-400/20 dark:bg-emerald-400/10 dark:text-emerald-200">
            <ShieldCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            {copy.reviews.policy}
          </p>
        </Reveal>
      </div>
    </section>
  );
}

/** The four steps as a route: pins down a line, the way a map draws a journey. */
export function StepsSection() {
  return (
    <section
      aria-labelledby="seo-steps-title"
      className="mx-auto max-w-400 px-4 pt-20 lg:w-[92%] lg:px-0 lg:pt-28"
    >
      <Heading
        id="seo-steps-title"
        eyebrow={copy.steps.eyebrow}
        title={copy.steps.title}
        accent={copy.steps.accent}
        subtitle={copy.steps.subtitle}
        icon={MapPin}
        align="left"
      />

      <Reveal className="mt-10 overflow-hidden rounded-3xl ring-1 ring-black/5 dark:ring-white/10">
        <Image
          src="/images/features/seo-shopfront.webp"
          alt={copy.steps.photo.alt}
          width={1448}
          height={1086}
          sizes="(min-width: 1024px) 92vw, 100vw"
          className="h-52 w-full object-cover object-center sm:h-64 lg:h-80"
        />
      </Reveal>
      <Reveal>
        <p className="mt-3 text-[14px] leading-6 text-text-secondary">{copy.steps.photo.caption}</p>
      </Reveal>

      <Reveal group step={0.1} role="list" className="relative mt-10 max-w-3xl">
        {/* the route line the pins sit on */}
        <span
          aria-hidden="true"
          className="absolute top-2 bottom-2 left-[1.0625rem] w-px border-l-2 border-dashed border-emerald-500/40"
        />
        {copy.steps.items.map((item, index) => (
          <Reveal key={item.title} role="listitem" className="relative flex gap-5 pb-8 last:pb-0">
            <span
              aria-hidden="true"
              className="relative z-10 grid size-9 shrink-0 place-items-center rounded-full border-2 border-white bg-linear-to-br from-emerald-500 to-teal-600 font-display text-[12px] font-extrabold text-white shadow-md dark:border-background"
            >
              {index + 1}
            </span>
            <div className="min-w-0 pt-1">
              <h3 className="font-display text-[18px] leading-6 font-bold text-foreground">
                {item.title}
              </h3>
              <p className="mt-1.5 text-[15px] leading-7 text-text-secondary">{item.text}</p>
            </div>
          </Reveal>
        ))}
      </Reveal>

      <Reveal className="mt-8 max-w-3xl">
        <p className="flex items-start gap-3 rounded-2xl border border-info-border bg-info-soft px-4 py-3 text-[14px] leading-6 text-info-soft-foreground">
          <ShieldCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          {copy.steps.note}
        </p>
      </Reveal>
    </section>
  );
}

/** Ownership as a quiet strip, not three more big cards. */
export function OwnershipStrip() {
  return (
    <section
      aria-labelledby="seo-ownership-title"
      className="mx-auto max-w-400 px-4 pt-20 lg:w-[92%] lg:px-0 lg:pt-28"
    >
      <Reveal className="rounded-3xl border border-border bg-card p-6 sm:p-8">
        <h2
          id="seo-ownership-title"
          className="font-display text-[22px] leading-7 font-extrabold tracking-tight text-foreground"
        >
          {copy.ownership.title}
        </h2>
        <Reveal group step={0.08} role="list" className="mt-5 grid gap-5 sm:grid-cols-3">
          {copy.ownership.items.map((item) => (
            <Reveal key={item.title} role="listitem" className="flex gap-3">
              <span
                aria-hidden="true"
                className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300"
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

/** Six questions as native `<details>`, in two columns so the page does not end in a long stack. */
export function SeoFaqSection() {
  return (
    <section
      aria-labelledby="seo-faq-title"
      className="mx-auto max-w-400 px-4 pt-20 lg:w-[92%] lg:px-0 lg:pt-28"
    >
      <Heading
        id="seo-faq-title"
        eyebrow={copy.faq.eyebrow}
        title={copy.faq.title}
        accent={copy.faq.accent}
        subtitle={copy.faq.subtitle}
        icon={Search}
        align="left"
      />
      <Reveal group step={0.05} className="mt-10 grid gap-3 md:grid-cols-2 md:items-start">
        {copy.faq.items.map((item) => (
          <Reveal key={item.q}>
            <details className="group rounded-2xl border border-border bg-card transition-colors duration-200 open:border-emerald-600/30 hover:border-emerald-600/30">
              <summary className="flex cursor-pointer list-none items-start gap-3 rounded-2xl px-5 py-4 text-[15.5px] leading-6 font-semibold text-foreground focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:outline-none [&::-webkit-details-marker]:hidden">
                <span className="flex-1">{item.q}</span>
                <span
                  aria-hidden="true"
                  className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-emerald-50 text-emerald-700 transition-transform duration-250 ease-expo group-open:rotate-45 dark:bg-emerald-400/10 dark:text-emerald-300"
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
export function seoFaqJsonLd() {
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
