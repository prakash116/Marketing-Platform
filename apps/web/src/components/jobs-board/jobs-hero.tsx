import { DELIVERABLES, type Deliverable } from "@aurevia/shared";
import {
  ArrowRight,
  Building2,
  Clapperboard,
  Image as ImageIcon,
  Megaphone,
  PartyPopper,
  Sparkles,
  Store,
  UserRound,
  Video,
  Play,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";

import { AccentTitle } from "@/components/landing/accent-title";
import { cn } from "@/lib/utils";

import { jobsBoardCopy as copy } from "./copy";

import type { Route } from "next";

const FORMAT_ICONS: Partial<Record<Deliverable, LucideIcon>> = {
  INSTA_REEL: Clapperboard,
  INSTA_STORY: Sparkles,
  INSTA_POST: ImageIcon,
  YT_VIDEO: Play,
  YT_SHORT: Play,
  STORE_VISIT: Store,
  EVENT_APPEARANCE: PartyPopper,
  UGC_VIDEO: Video,
};
const FORMATS: Deliverable[] = [
  "INSTA_REEL",
  "UGC_VIDEO",
  "YT_SHORT",
  "STORE_VISIT",
  "EVENT_APPEARANCE",
  "INSTA_STORY",
];
const FORMAT_DOTS = [
  "bg-pink-400",
  "bg-orange-400",
  "bg-red-400",
  "bg-emerald-400",
  "bg-amber-300",
  "bg-sky-400",
];
const POSTER_ICONS: Record<string, LucideIcon> = {
  agency: Megaphone,
  business: Building2,
  customer: UserRound,
};
const STEP_TONES = [
  "from-accent-500 to-violet-500",
  "from-pink-500 to-coral-500",
  "from-emerald-400 to-teal-500",
];

/**
 * Top of /jobs: the textured dark-to-violet panel used across the public pages, with the
 * headline, who posts here, the most common formats as quick filters and a "how it works" card.
 * Server-rendered; the only numbers are the live open-brief count.
 */
export function JobsHero({ openCount }: { openCount: number }) {
  return (
    <section className="relative px-4 lg:px-0">
      <div className="relative isolate mx-auto max-w-400 overflow-hidden rounded-b-3xl text-white lg:w-[92%] lg:rounded-3xl lg:shadow-[0_24px_60px_-30px_rgb(49_46_129/0.45)] dark:lg:shadow-none">
        <Backdrop />

        <div className="relative grid gap-10 px-5 pt-10 pb-10 sm:px-8 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-center lg:gap-14 lg:px-14 lg:pt-10 lg:pb-10">
          <div className="max-w-2xl">
            <span className="inline-flex h-8 items-center gap-2 rounded-pill border border-white/20 bg-white/10 px-3.5 text-[11px] font-bold tracking-[0.14em] uppercase backdrop-blur-sm">
              <Sparkles className="size-3.5 text-[#ffb39c]" aria-hidden="true" />
              {copy.eyebrow}
            </span>

            <h1 className="mt-5 font-display text-[40px] leading-[1.02] font-extrabold tracking-[-0.03em] text-balance sm:text-[56px] lg:text-[64px]">
              <AccentTitle text={copy.title} accent={copy.titleAccent} tone="light" />
            </h1>
            <p className="mt-5 max-w-xl text-[16px] leading-7 text-white/80 sm:text-[18px]">
              {copy.intro}
            </p>

            {/* Who posts: the three kinds of poster the board carries. */}
            <div className="mt-7">
              <p className="text-[11px] font-bold tracking-[0.14em] text-white/55 uppercase">
                {copy.hero.postersLabel}
              </p>
              <ul className="mt-2.5 flex flex-wrap gap-2">
                {copy.hero.posters.map((poster) => {
                  const Icon = POSTER_ICONS[poster.key] ?? Building2;
                  return (
                    <li
                      key={poster.key}
                      className="inline-flex h-9 items-center gap-2 rounded-pill border border-white/15 bg-white/10 px-3.5 text-[13px] font-medium backdrop-blur-sm"
                    >
                      <Icon className="size-4 text-[#ffc6b3]" aria-hidden="true" />
                      {poster.label}
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Quick filters by format. */}
            <div className="mt-6">
              <p className="text-[11px] font-bold tracking-[0.14em] text-white/55 uppercase">
                {copy.hero.formats}
              </p>
              <ul className="mt-2.5 flex flex-wrap gap-2">
                {FORMATS.map((value, index) => {
                  const Icon = FORMAT_ICONS[value] ?? Sparkles;
                  const label = DELIVERABLES.find((d) => d.value === value)?.label ?? value;
                  return (
                    <li key={value}>
                      <Link
                        href={`/jobs?deliverable=${value}#board` as Route}
                        className="group inline-flex h-9 items-center gap-2 rounded-pill border border-white/15 bg-white/[0.06] px-3.5 text-[13px] font-medium text-white/90 transition-colors hover:border-white/40 hover:bg-white/15"
                      >
                        <span
                          aria-hidden="true"
                          className={cn("size-1.5 rounded-full", FORMAT_DOTS[index])}
                        />
                        <Icon className="size-3.5 opacity-80" aria-hidden="true" />
                        {label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
              <Link
                href={"/jobs#board"}
                className="group inline-flex h-12 items-center gap-2 rounded-pill bg-linear-to-r from-accent-500 via-violet-500 to-coral-500 px-6 text-[15px] font-semibold text-white shadow-[0_16px_30px_-14px_rgb(124_58_237/0.9)] transition hover:-translate-y-px hover:brightness-110"
              >
                {copy.hero.browse}
                <ArrowRight
                  className="size-4 transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
              <p className="flex items-baseline gap-2">
                <span className="font-display text-[30px] leading-none font-extrabold tracking-tight">
                  {copy.hero.openJobs(openCount)}
                </span>
                <span className="text-[14px] text-white/70">{copy.hero.openJobsLabel}</span>
              </p>
            </div>
          </div>

          {/* How it works: glass card with three gradient-numbered steps. */}
          <aside aria-label={copy.hero.stepsTitle} className="relative">
            <span
              aria-hidden="true"
              className="absolute -top-11 right-2 hidden -rotate-6 items-end gap-1 font-hand text-[26px] leading-none text-[#ffc6b3] lg:flex"
            >
              {copy.hero.note}
              <svg viewBox="0 0 60 40" className="mt-1 size-9 rotate-12" fill="none">
                <path
                  d="M4 6c18 2 34 10 44 28M40 30l8 5 2-10"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            <div className="rounded-3xl border border-white/15 bg-white/10 p-5 shadow-[0_30px_60px_-30px_rgb(2_6_23/0.7)] backdrop-blur-md sm:p-6">
              <p className="text-[11px] font-bold tracking-[0.14em] text-white/60 uppercase">
                {copy.hero.stepsTitle}
              </p>
              <ol className="mt-4 space-y-4">
                {copy.hero.steps.map((step, index) => (
                  <li key={step.title} className="flex gap-3.5">
                    <span
                      className={cn(
                        "flex size-9 shrink-0 items-center justify-center rounded-xl bg-linear-to-br text-[13px] font-extrabold text-white shadow-md",
                        STEP_TONES[index],
                      )}
                    >
                      {index + 1}
                    </span>
                    <span>
                      <span className="block text-[15px] font-semibold">{step.title}</span>
                      <span className="block text-[13px] leading-5 text-white/70">{step.body}</span>
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}

function Backdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <div className="absolute inset-0 bg-linear-to-br from-[#161436] via-[#2b2a6e] via-55% to-[#6d4bd8]" />
      <div className="absolute -top-32 right-[20%] size-[440px] rounded-full bg-coral-500/30 blur-3xl motion-safe:animate-blob-drift" />
      <div className="absolute -bottom-40 -left-20 size-[420px] rounded-full bg-sky-500/25 blur-3xl motion-safe:animate-blob-drift-slow" />
      <div className="absolute inset-0 bg-[repeating-linear-gradient(135deg,rgb(255_255_255/0.045)_0_1px,transparent_1px_14px)] [mask-image:linear-gradient(to_bottom,black,transparent_55%)]" />
      <div className="absolute inset-y-0 left-0 w-2/3 bg-[radial-gradient(rgb(255_255_255/0.35)_1px,transparent_1px)] [mask-image:radial-gradient(ellipse_at_top_left,black,transparent_70%)] bg-size-[22px_22px] opacity-60" />
      <div className="absolute top-1/2 right-[14%] hidden -translate-y-1/2 lg:block">
        {[640, 480, 320].map((size) => (
          <span
            key={size}
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/[0.07]"
            style={{ width: size, height: size }}
          />
        ))}
      </div>
      <svg
        className="absolute inset-x-0 bottom-0 h-40 w-full text-white/[0.08]"
        viewBox="0 0 1200 160"
        preserveAspectRatio="none"
        fill="none"
        stroke="currentColor"
      >
        {[0, 1, 2, 3, 4, 5].map((line) => (
          <path
            key={line}
            d={`M0 ${70 + line * 16} C 200 ${30 + line * 16}, 380 ${120 + line * 16}, 600 ${70 + line * 16} S 1000 ${20 + line * 16}, 1200 ${80 + line * 16}`}
          />
        ))}
      </svg>
      <div className="absolute inset-0 bg-noise opacity-[0.18] mix-blend-overlay" />
    </div>
  );
}
