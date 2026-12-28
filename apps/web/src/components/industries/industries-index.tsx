import { ArrowRight, ArrowUpRight, Check } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { AccentTitle } from "@/components/landing/accent-title";
import { Reveal } from "@/components/motion/reveal";
import { authLinks } from "@/components/site-header/nav-config";
import { cn } from "@/lib/utils";

import { INDEX, SHARED, industriesCopy } from "./copy";
import { INDUSTRY_ICONS, INDUSTRY_PALETTES, INDUSTRY_SLUGS } from "./industries";
import { IndustryScene } from "./industry-scene";

import type { Route } from "next";

/** Top of /industries: a plain headline over a six-colour tile wall. */
export function IndustriesIndexHero() {
  return (
    <section className="mx-auto grid max-w-400 gap-10 px-4 pt-12 sm:pt-16 lg:w-[92%] lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:items-center lg:px-0 lg:pt-20">
      <div className="max-w-3xl">
        <p className="inline-flex items-center gap-2 rounded-pill border border-accent-200 bg-accent-50 px-3 py-1 text-[12px] font-bold tracking-wider text-accent-700 uppercase dark:border-white/10 dark:bg-white/5 dark:text-accent-300">
          {INDEX.hero.eyebrow}
        </p>
        <h1 className="mt-5 font-display text-[40px] leading-[1.04] font-extrabold tracking-[-0.03em] text-balance text-foreground sm:text-[54px] lg:text-[64px]">
          <AccentTitle text={INDEX.hero.title} accent={INDEX.hero.accent} />
        </h1>
        <p className="mt-6 max-w-2xl text-[16px] leading-7 text-text-secondary sm:text-[18px] sm:leading-8">
          {INDEX.hero.intro}
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href={`${authLinks.signup}?ref=industries`}
            className="group inline-flex h-12 items-center gap-2 rounded-pill bg-linear-to-r from-accent-600 to-coral-500 px-6 text-[15px] font-semibold text-white shadow-[0_16px_30px_-14px_rgb(99_102_241/0.8)] transition hover:-translate-y-px focus-visible:ring-2 focus-visible:ring-accent-600 focus-visible:ring-offset-2 focus-visible:outline-none"
          >
            {INDEX.hero.primary}
            <ArrowRight
              className="size-4 transition-transform group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </Link>
          <Link
            href="#industries-grid-title"
            className="inline-flex h-12 items-center rounded-pill border border-border bg-card px-5 text-[15px] font-semibold text-foreground transition hover:bg-muted focus-visible:ring-2 focus-visible:ring-accent-600 focus-visible:outline-none"
          >
            {INDEX.hero.secondary}
          </Link>
        </div>
      </div>
      <IndustryScene
        kind="index"
        label={SHARED.indexSceneLabel}
        className="mx-auto max-w-sm lg:max-w-none"
      />
    </section>
  );
}

/** The six pages as tall tiles: icon, name, one line, and three of its plays. */
export function IndustriesGrid() {
  return (
    <section
      aria-labelledby="industries-grid-title"
      className="mx-auto max-w-400 scroll-mt-24 px-4 pt-14 lg:w-[92%] lg:px-0 lg:pt-20"
    >
      <h2 id="industries-grid-title" className="sr-only">
        {INDEX.gridLabel}
      </h2>
      <Reveal group step={0.06} role="list" className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {INDUSTRY_SLUGS.map((slug, index) => {
          const Icon = INDUSTRY_ICONS[slug];
          const palette = INDUSTRY_PALETTES[slug];
          const c = industriesCopy.industries[slug];
          return (
            <Reveal key={slug} role="listitem">
              <Link
                href={`/industries/${slug}` as Route}
                className={cn(
                  "group relative isolate flex h-full min-h-80 flex-col overflow-hidden rounded-3xl border border-border bg-linear-to-br p-7 text-foreground transition-[transform,box-shadow] duration-300 ease-expo hover:-translate-y-1.5 hover:shadow-[0_24px_48px_-24px_rgb(15_23_42/0.35)] focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none dark:from-white/[0.04] dark:to-transparent",
                  palette.wash,
                  palette.ring,
                )}
              >
                <span aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
                  <span
                    className={cn(
                      "absolute -top-16 -right-16 size-48 rounded-full blur-3xl transition-transform duration-500 group-hover:scale-125",
                      palette.glow,
                    )}
                  />
                  <Icon
                    className={cn(
                      "absolute -right-6 -bottom-8 size-40 opacity-[0.08] transition-transform duration-500 ease-expo group-hover:scale-110 group-hover:-rotate-12",
                      palette.text,
                    )}
                  />
                </span>
                <span className="flex items-start justify-between">
                  <span
                    className={cn(
                      "grid size-12 place-items-center rounded-2xl shadow-[0_10px_20px_-8px_rgb(15_23_42/0.4)] ring-4 ring-white/70 transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6 dark:ring-white/10",
                      palette.tile,
                    )}
                  >
                    <Icon className="size-5.5" aria-hidden="true" />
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
                </span>
                <span className="mt-8 font-display text-[24px] leading-8 font-extrabold">
                  {c.name}
                </span>
                <span className="mt-1 text-[14.5px] leading-6 text-text-secondary">{c.short}</span>
                <ul className="mt-5 flex flex-col gap-1.5 text-[13.5px] leading-5 text-foreground/80">
                  {c.plays.items.slice(0, 3).map((p) => (
                    <li key={p.title} className="flex items-center gap-2">
                      <Check className={cn("size-3.5 shrink-0", palette.text)} aria-hidden="true" />
                      {p.title}
                    </li>
                  ))}
                </ul>
                <span
                  className={cn(
                    "mt-auto inline-flex w-fit items-center gap-1.5 pt-6 text-[13.5px] font-semibold transition-[gap] group-hover:gap-2.5",
                    palette.text,
                  )}
                >
                  {INDEX.open}
                  <ArrowUpRight
                    className="size-4 transition-transform duration-250 ease-expo group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    aria-hidden="true"
                  />
                </span>
              </Link>
            </Reveal>
          );
        })}
      </Reveal>
    </section>
  );
}

/** Why one page per trade: three short reasons. */
export function WhySection() {
  return (
    <section
      aria-labelledby="industries-why-title"
      className="mx-auto max-w-400 px-4 pt-20 lg:w-[92%] lg:px-0 lg:pt-28"
    >
      <Reveal className="mx-auto max-w-2xl text-center">
        <p className="inline-flex items-center gap-2 rounded-pill border border-accent-200 bg-accent-50 px-3 py-1 text-[12px] font-bold tracking-wider text-accent-700 uppercase dark:border-white/10 dark:bg-white/5 dark:text-accent-300">
          {INDEX.whyEyebrow}
        </p>
        <h2
          id="industries-why-title"
          className="mt-4 font-display text-[30px] leading-9 font-extrabold tracking-[-0.02em] text-foreground sm:text-[40px] sm:leading-[48px]"
        >
          <AccentTitle text={INDEX.whyTitle} accent={INDEX.whyAccent} />
        </h2>
      </Reveal>
      <Reveal group step={0.07} className="mt-12 grid gap-5 md:grid-cols-3">
        {INDEX.why.map((item, i) => (
          <Reveal key={item.title}>
            <article className="h-full rounded-3xl border border-border bg-card p-7">
              <span
                className="font-display text-[13px] font-bold text-accent-600 tabular-nums"
                aria-hidden="true"
              >
                {String(i + 1).padStart(2, "0")}
              </span>
              <h3 className="mt-3 font-display text-[20px] leading-7 font-bold text-foreground">
                {item.title}
              </h3>
              <p className="mt-2 text-[14.5px] leading-6 text-text-secondary">{item.body}</p>
            </article>
          </Reveal>
        ))}
      </Reveal>
    </section>
  );
}

/** The flat-lay photograph between the tile wall and the why section. */
export function IndexPhoto() {
  return (
    <div className="mx-auto max-w-400 px-4 pt-20 lg:w-[92%] lg:px-0 lg:pt-28">
      <Reveal variant="scale">
        <figure className="overflow-hidden rounded-3xl border border-border bg-card">
          <Image
            src="/images/industries/hero.webp"
            alt={INDEX.photo.alt}
            width={1536}
            height={1024}
            sizes="(min-width: 1024px) 92vw, 100vw"
            className="aspect-4/3 w-full object-cover sm:aspect-21/9"
          />
          <figcaption className="px-5 py-4 text-[14px] leading-6 text-text-secondary">
            {INDEX.photo.caption}
          </figcaption>
        </figure>
      </Reveal>
    </div>
  );
}

/** Not on the list: a plain panel with one CTA. */
export function NotListedPanel() {
  return (
    <section
      aria-labelledby="industries-notlisted-title"
      className="mx-auto max-w-400 px-4 pt-20 lg:w-[92%] lg:px-0 lg:pt-28"
    >
      <Reveal className="grid gap-6 rounded-3xl border border-dashed border-border bg-card p-7 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center lg:p-10">
        <div>
          <h2
            id="industries-notlisted-title"
            className="font-display text-[24px] leading-8 font-extrabold text-foreground"
          >
            {INDEX.notListed.title}
          </h2>
          <p className="mt-3 max-w-2xl text-[15px] leading-7 text-text-secondary">
            {INDEX.notListed.body}
          </p>
        </div>
        <Link
          href={`${authLinks.signup}?ref=industries-other`}
          className="inline-flex h-12 w-fit items-center gap-2 rounded-pill border border-border px-6 text-[15px] font-semibold text-foreground transition hover:bg-muted focus-visible:ring-2 focus-visible:ring-accent-600 focus-visible:outline-none"
        >
          {INDEX.notListed.cta}
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </Reveal>
    </section>
  );
}
