import { ArrowRight, Check } from "lucide-react";
import Link from "next/link";

import { AccentTitle } from "@/components/landing/accent-title";
import { authLinks } from "@/components/site-header/nav-config";
import { cn } from "@/lib/utils";

import { industriesCopy } from "./copy";
import { INDUSTRY_ICONS, INDUSTRY_PALETTES, type IndustrySlug } from "./industries";
import { IndustryScene } from "./industry-scene";

/**
 * Three hero shells, so the six pages do not open the same way:
 *  - dark: an ink panel with the 3D object lit on the right (restaurants, gyms)
 *  - light: a pale split with the 3D object on the left (salons, clinics)
 *  - band: a full-width tinted band with the object beside the text (retail, coaching)
 * The drawn artefact moves down into whichever section the layout gives it to.
 */
export function IndustryHero({ slug }: { slug: IndustrySlug }) {
  const copy = industriesCopy.industries[slug].hero;
  const palette = INDUSTRY_PALETTES[slug];
  const Icon = INDUSTRY_ICONS[slug];
  const dark = palette.hero === "dark";
  const band = palette.hero === "band";

  const text = (
    <div className="max-w-2xl">
      <span
        className={cn(
          "inline-flex h-8 items-center gap-2 rounded-pill border px-3.5 text-[11px] font-bold tracking-[0.14em] uppercase backdrop-blur-sm",
          palette.eyebrow,
        )}
      >
        <Icon className="size-3.5" aria-hidden="true" />
        {copy.eyebrow}
      </span>
      <h1
        className={cn(
          "mt-5 font-display text-[38px] leading-[1.04] font-extrabold tracking-[-0.03em] text-balance sm:text-[50px] lg:text-[56px]",
          dark ? "text-white" : "text-foreground",
        )}
      >
        <AccentTitle text={copy.title} accent={copy.accent} tone={dark ? "light" : "brand"} />
      </h1>
      <p
        className={cn(
          "mt-6 max-w-xl text-[16px] leading-7 sm:text-[18px] sm:leading-8",
          dark ? "text-white/75" : "text-text-secondary",
        )}
      >
        {copy.intro}
      </p>
      <div className="mt-8 flex flex-wrap items-center gap-3">
        <Link
          href={`${authLinks.signup}?ref=industries-${slug}`}
          className={cn(
            "group inline-flex h-12 items-center gap-2 rounded-pill px-6 text-[15px] font-semibold transition hover:-translate-y-px hover:brightness-105 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none",
            palette.cta,
            palette.ring,
          )}
        >
          {copy.primary}
          <ArrowRight
            className="size-4 transition-transform group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        </Link>
        <Link
          href="#industry-week-title"
          className={cn(
            "inline-flex h-12 items-center gap-2 rounded-pill border px-5 text-[15px] font-semibold transition focus-visible:ring-2 focus-visible:outline-none",
            dark
              ? "border-white/20 text-white/90 hover:bg-white/10 focus-visible:ring-white/70"
              : "border-border bg-card text-foreground hover:bg-muted",
            !dark && palette.ring,
          )}
        >
          {copy.secondary}
        </Link>
      </div>
      <ul
        className={cn(
          "mt-8 flex flex-wrap gap-x-6 gap-y-2 text-[13.5px]",
          dark ? "text-white/70" : "text-text-secondary",
        )}
      >
        {copy.assurances.map((item) => (
          <li key={item} className="inline-flex items-center gap-2">
            <Check
              className={cn("size-4", dark ? "text-white" : palette.text)}
              aria-hidden="true"
            />
            {item}
          </li>
        ))}
      </ul>
    </div>
  );

  if (band) {
    return (
      <section className="relative">
        <div
          className={cn(
            "relative isolate overflow-hidden bg-linear-to-br pb-12 lg:pb-16",
            palette.wash,
            "dark:from-slate-900 dark:to-slate-950",
          )}
        >
          <Texture slug={slug} />
          <div className="relative mx-auto grid max-w-400 gap-12 px-4 pt-12 sm:pt-16 lg:w-[92%] lg:grid-cols-[minmax(0,1fr)_minmax(0,30rem)] lg:items-start lg:gap-16 lg:px-0 lg:pt-20">
            {text}
            {/* Hangs over the band's bottom edge on desktop; stacks below the text on mobile. */}
            <div className="mx-auto w-full max-w-md lg:translate-y-6">
              <IndustryScene
                kind={slug}
                label={industriesCopy.industries[slug].sceneLabel}
                className="mx-auto max-w-md lg:max-w-none"
              />
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="relative px-4 lg:px-0">
      <div
        className={cn(
          "relative isolate mx-auto max-w-400 overflow-hidden rounded-b-3xl lg:w-[92%] lg:rounded-3xl",
          dark ? "bg-[#0a0f1c] text-white" : "border border-border bg-card",
        )}
      >
        <Texture slug={slug} />
        <div
          className={cn(
            "relative grid gap-12 px-5 pt-12 pb-14 sm:px-8 lg:items-center lg:gap-16 lg:px-14 lg:pt-16 lg:pb-16",
            dark
              ? "lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]"
              : "lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]",
          )}
        >
          {dark ? (
            text
          ) : (
            <IndustryScene
              kind={slug}
              label={industriesCopy.industries[slug].sceneLabel}
              className="mx-auto max-w-md lg:max-w-none"
            />
          )}
          {dark ? (
            <IndustryScene
              kind={slug}
              label={industriesCopy.industries[slug].sceneLabel}
              className="mx-auto max-w-md lg:max-w-none"
            />
          ) : (
            text
          )}
        </div>
      </div>
    </section>
  );
}

/** Backdrop per shell: glow and grain, in the industry's own hue. */
function Texture({ slug }: { slug: IndustrySlug }) {
  const palette = INDUSTRY_PALETTES[slug];
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
      <div
        className={cn(
          "absolute -top-32 -right-20 size-[28rem] rounded-full blur-3xl",
          palette.glow,
        )}
      />
      <div
        className={cn(
          "absolute -bottom-40 -left-24 size-[24rem] rounded-full opacity-60 blur-3xl",
          palette.glow,
        )}
      />
      <div className="absolute inset-0 bg-dot-grid mask-[radial-gradient(70%_60%_at_80%_20%,black,transparent)] text-foreground/10" />
      <div className="absolute inset-0 bg-noise opacity-[0.18] mix-blend-soft-light" />
    </div>
  );
}
