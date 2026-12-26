import { ArrowRight, Check, MapPin, Search } from "lucide-react";
import Link from "next/link";

import { AccentTitle } from "@/components/landing/accent-title";
import { authLinks } from "@/components/site-header/nav-config";

import { seoCopy } from "./copy";
import { MapSearch } from "./map-search";

const copy = seoCopy.hero;

/**
 * Top of /features/seo.
 *
 * Deliberately not the dark brand panel the other feature pages open with: local
 * search happens on a bright phone screen in the middle of a street, so this hero
 * is light, and the first thing on it is the search a customer actually types.
 */
export function SeoHero() {
  return (
    <section className="relative isolate overflow-hidden px-4 pt-10 pb-16 lg:px-0 lg:pt-16 lg:pb-24">
      <Backdrop />

      <div className="mx-auto grid max-w-400 gap-12 lg:w-[92%] lg:grid-cols-[minmax(0,1fr)_minmax(0,440px)] lg:items-center lg:gap-16">
        <div className="max-w-2xl">
          <span className="inline-flex h-8 items-center gap-2 rounded-pill border border-emerald-600/20 bg-emerald-50 px-3.5 text-[11px] font-bold tracking-[0.14em] text-emerald-800 uppercase dark:border-emerald-400/20 dark:bg-emerald-400/10 dark:text-emerald-300">
            <MapPin className="size-3.5" aria-hidden="true" />
            {copy.eyebrow}
          </span>

          <h1 className="mt-5 font-display text-[38px] leading-[1.05] font-extrabold tracking-[-0.03em] text-balance text-foreground sm:text-[52px] lg:text-[58px]">
            <AccentTitle text={copy.title} accent={copy.accent} />
          </h1>

          {/* The search itself, as a real-looking field: this is the moment the page is about. */}
          <div className="mt-7 max-w-md">
            <p className="text-[11px] font-bold tracking-[0.12em] text-text-secondary uppercase">
              {copy.searchLabel}
            </p>
            <div className="mt-2 flex items-center gap-3 rounded-pill border border-border bg-card px-4 py-3 shadow-[0_12px_28px_-18px_rgb(15_23_42/0.5)]">
              <Search aria-hidden="true" className="size-4 shrink-0 text-text-secondary" />
              <span className="min-w-0 flex-1 truncate text-[15px] text-foreground">
                {copy.searchQuery}
              </span>
              <span className="hidden shrink-0 rounded-pill bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-800 sm:block dark:bg-emerald-400/10 dark:text-emerald-300">
                {copy.searchHint}
              </span>
            </div>
          </div>

          <p className="mt-6 max-w-xl text-[16px] leading-7 text-text-secondary sm:text-[17px] sm:leading-8">
            {copy.intro}
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              href={`${authLinks.signup}?ref=seo`}
              className="group inline-flex h-12 items-center gap-2 rounded-pill bg-linear-to-r from-emerald-600 to-teal-600 px-6 text-[15px] font-semibold text-white shadow-[0_16px_30px_-14px_rgb(13_148_136/0.9)] transition hover:-translate-y-px hover:brightness-110 focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 focus-visible:outline-none"
            >
              {copy.primary}
              <ArrowRight
                className="size-4 transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
            <a
              href="#seo-work-title"
              className="hover:bg-surface-muted inline-flex h-12 items-center gap-2 rounded-pill border border-border bg-card px-6 text-[15px] font-semibold text-foreground transition-colors focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:outline-none"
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
                <Check
                  className="size-4 text-emerald-600 dark:text-emerald-400"
                  aria-hidden="true"
                />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <MapSearch />
      </div>
    </section>
  );
}

function Backdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <div className="absolute inset-0 bg-linear-to-b from-emerald-50/80 via-background to-background dark:from-emerald-400/[0.07] dark:via-background dark:to-background" />
      {/* street-grid lines, faint: the page's whole subject is a neighbourhood */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,rgb(15_23_42/0.05)_1px,transparent_1px),linear-gradient(to_bottom,rgb(15_23_42/0.05)_1px,transparent_1px)] [mask-image:radial-gradient(ellipse_at_top,black,transparent_70%)] bg-size-[56px_56px] dark:bg-[linear-gradient(to_right,rgb(255_255_255/0.06)_1px,transparent_1px),linear-gradient(to_bottom,rgb(255_255_255/0.06)_1px,transparent_1px)]" />
      <div className="absolute -top-24 right-[10%] size-[380px] rounded-full bg-teal-400/15 blur-3xl motion-safe:animate-blob-drift" />
    </div>
  );
}
