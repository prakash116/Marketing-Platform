import { Suspense } from "react";

import { landingCopy } from "@/app/(marketing)/copy";
import { getLookups } from "@/lib/api/landing";

import { FeaturedCreators, FeaturedCreatorsSkeleton } from "./featured-creators";
import { HeroBackdrop } from "./hero-backdrop";
import { HeroChips, heroChips } from "./hero-chips";
import { HeroEnter } from "./hero-motion";
import { HeroSearch } from "./hero-search";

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
