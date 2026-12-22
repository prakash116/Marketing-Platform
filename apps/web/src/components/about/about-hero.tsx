import { ArrowRight, Briefcase, Building2, Sparkles, Users, type LucideIcon } from "lucide-react";
import Link from "next/link";

import { AccentTitle } from "@/components/landing/accent-title";
import { CountUp } from "@/components/landing/count-up";
import { cn } from "@/lib/utils";

import { aboutCopy as copy } from "./copy";

import type { PublicStats } from "@aurevia/shared";

interface StatTile {
  key: "creators" | "businesses" | "jobsPosted";
  value: number;
  icon: LucideIcon;
  tone: string;
}

/** The three public counts shown on /about. Money is never one of them. */
export function aboutStatTiles(stats: PublicStats): StatTile[] {
  const tiles: StatTile[] = [
    { key: "creators", value: stats.creators, icon: Users, tone: "from-accent-500 to-violet-500" },
    {
      key: "businesses",
      value: stats.businesses,
      icon: Building2,
      tone: "from-pink-500 to-coral-500",
    },
    {
      key: "jobsPosted",
      value: stats.jobsPosted,
      icon: Briefcase,
      tone: "from-emerald-400 to-teal-500",
    },
  ];
  return tiles.filter((tile) => tile.value > 0);
}

/**
 * Top of /about: the textured dark-to-violet panel shared by the public pages, with the
 * headline, two CTAs and, when the stats endpoint answered, three live counters in a glass card.
 */
export function AboutHero({ stats }: { stats: PublicStats | null }) {
  const tiles = stats ? aboutStatTiles(stats) : [];
  return (
    <section className="relative px-4 lg:px-0">
      <div className="relative isolate mx-auto max-w-400 overflow-hidden rounded-b-3xl text-white lg:w-[92%] lg:rounded-3xl lg:shadow-[0_24px_60px_-30px_rgb(49_46_129/0.45)] dark:lg:shadow-none">
        <Backdrop />

        <div className="relative grid gap-10 px-5 pt-12 pb-12 sm:px-8 lg:grid-cols-[minmax(0,1fr)_400px] lg:items-center lg:gap-14 lg:px-14 lg:pt-16 lg:pb-16">
          <div className="max-w-2xl">
            <span className="inline-flex h-8 items-center gap-2 rounded-pill border border-white/20 bg-white/10 px-3.5 text-[11px] font-bold tracking-[0.14em] uppercase backdrop-blur-sm">
              <Sparkles className="size-3.5 text-[#ffb39c]" aria-hidden="true" />
              {copy.hero.eyebrow}
            </span>

            <h1 className="mt-5 font-display text-[40px] leading-[1.02] font-extrabold tracking-[-0.03em] text-balance sm:text-[56px] lg:text-[64px]">
              <AccentTitle text={copy.hero.title} accent={copy.hero.accent} tone="light" />
            </h1>
            <p className="mt-6 max-w-xl text-[16px] leading-7 text-white/80 sm:text-[18px] sm:leading-8">
              {copy.hero.intro}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/creators"
                className="group inline-flex h-12 items-center gap-2 rounded-pill bg-linear-to-r from-accent-500 via-violet-500 to-coral-500 px-6 text-[15px] font-semibold text-white shadow-[0_16px_30px_-14px_rgb(124_58_237/0.9)] transition hover:-translate-y-px hover:brightness-110 focus-visible:ring-2 focus-visible:ring-white/80 focus-visible:ring-offset-2 focus-visible:ring-offset-surface-dark focus-visible:outline-none"
              >
                {copy.hero.primary}
                <ArrowRight
                  className="size-4 transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
              <Link
                href="/jobs"
                className="inline-flex h-12 items-center gap-2 rounded-pill border border-white/30 bg-white/10 px-6 text-[15px] font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-white/80 focus-visible:outline-none"
              >
                {copy.hero.secondary}
              </Link>
            </div>
          </div>

          {tiles.length > 0 ? (
            <aside aria-label={copy.hero.statsLabel} className="relative">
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
                  {copy.hero.statsLabel}
                </p>
                <ul className="mt-4 space-y-3">
                  {tiles.map((tile) => {
                    const Icon = tile.icon;
                    return (
                      <li
                        key={tile.key}
                        className="flex items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.06] px-4 py-3.5"
                      >
                        <span
                          className={cn(
                            "flex size-10 shrink-0 items-center justify-center rounded-xl bg-linear-to-br text-white shadow-md",
                            tile.tone,
                          )}
                        >
                          <Icon className="size-5" aria-hidden="true" />
                        </span>
                        <span className="min-w-0">
                          <span className="block font-display text-[28px] leading-none font-extrabold tracking-tight tabular-nums">
                            <CountUp value={tile.value} format="count" className="inline-block" />
                          </span>
                          <span className="mt-1 block text-[13px] leading-5 text-white/70">
                            {copy.hero.stats[tile.key]}
                          </span>
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </aside>
          ) : null}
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
