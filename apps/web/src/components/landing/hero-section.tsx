import { ArrowRight, Sparkles, Store } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import { landingCopy } from "@/app/(marketing)/copy";
import { authLinks } from "@/components/site-header/nav-config";
import { getLookups } from "@/lib/api/landing";

import { FeaturedCreators, FeaturedCreatorsSkeleton } from "./featured-creators";
import { HeroBackdrop } from "./hero-backdrop";
import { HeroChips, heroChips } from "./hero-chips";
import { HeroEnter } from "./hero-motion";
import { HeroSearch } from "./hero-search";

import type { Route } from "next";

const copy = landingCopy.hero;

/**
 * Full-bleed hero: eyebrow, display title with the gradient phrase, subtitle, search,
 * quick-search chips and four featured creators (streamed in behind a same-size skeleton).
 * The backdrop runs dark at the top into the page background at the bottom, so the copy
 * is white in both themes and the creator cards sit on the light part. Sits below the
 * site header. Inside the container it gets a 24 px radius from `lg`; on phones it bleeds.
 */
export async function HeroSection() {
  const chips = heroChips(await getLookups());
  return (
    <section aria-labelledby="hero-title">
      <div className="relative isolate mx-auto max-w-400 overflow-hidden bg-card text-white lg:w-[92%] lg:rounded-3xl lg:shadow-[0_24px_60px_-30px_rgb(49_46_129/0.45)] dark:lg:shadow-none">
        <HeroBackdrop />
        <div className="relative px-4 pt-12 pb-10 sm:px-8 sm:pt-14 lg:px-12 lg:pt-16 lg:pb-14">
          <HeroEnter step="title">
            <p className="inline-flex h-8 items-center gap-2 rounded-pill border border-white/20 bg-white/10 px-3 text-[12px] font-semibold tracking-wide text-white/90 uppercase backdrop-blur-sm">
              <span
                aria-hidden="true"
                className="size-1.5 rounded-full bg-coral-400 shadow-[0_0_0_3px_rgb(255_154_128/0.25)]"
              />
              {copy.eyebrow}
            </p>
            <h1
              id="hero-title"
              className="mt-5 max-w-3xl font-display text-[40px] leading-[1.05] font-extrabold tracking-[-0.02em] text-balance sm:text-[56px] lg:text-[64px]"
            >
              {copy.titleStart}{" "}
              <span className="text-gradient-brand pr-[0.08em] font-serif-accent font-semibold tracking-normal italic">
                {copy.titleHighlight}
              </span>
            </h1>
          </HeroEnter>
          <HeroEnter step="subtitle">
            <p className="mt-4 max-w-2xl text-[16px] leading-6 text-white/78 sm:text-[18px] sm:leading-7">
              {copy.subtitle}
            </p>
            {/* One door per audience, before the search: businesses browse, creators sign up. */}
            <nav aria-label={copy.ctas.label} className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                href="/creators"
                className="group/cta inline-flex h-12 items-center gap-2 rounded-pill bg-white px-6 text-[15px] font-bold text-accent-800 shadow-[0_14px_30px_-10px_rgb(30_27_75/0.6)] transition-[transform,box-shadow] duration-250 ease-expo hover:-translate-y-0.5 hover:shadow-[0_20px_40px_-12px_rgb(30_27_75/0.7)] focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-accent-600 focus-visible:outline-none"
              >
                <Store className="size-4" aria-hidden="true" />
                {copy.ctas.hire}
                <ArrowRight
                  className="size-4 transition-transform duration-200 group-hover/cta:translate-x-1"
                  aria-hidden="true"
                />
              </Link>
              <Link
                href={`${authLinks.signup}?ref=hero-creator` as Route}
                className="inline-flex h-12 items-center gap-2 rounded-pill border border-white/40 bg-white/10 px-6 text-[15px] font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
              >
                <Sparkles className="size-4" aria-hidden="true" />
                {copy.ctas.join}
              </Link>
            </nav>
          </HeroEnter>
          <HeroEnter step="search" className="mt-8">
            <HeroSearch />
          </HeroEnter>
          <div className="mt-5">
            <HeroChips chips={chips} />
          </div>
          {/* Reserved height: the skeleton and the cards share one grid, so nothing shifts. */}
          <div className="mt-10 sm:mt-12">
            <Suspense fallback={<FeaturedCreatorsSkeleton />}>
              <FeaturedCreators />
            </Suspense>
          </div>
        </div>
      </div>
    </section>
  );
}
