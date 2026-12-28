import { formatISTDate } from "@aurevia/shared";
import { Briefcase, Building2, Sparkles, Users, type LucideIcon } from "lucide-react";

import { landingCopy } from "@/app/(marketing)/copy";
import { getLookups, getPublicStats } from "@/lib/api/landing";
import { cn } from "@/lib/utils";

import { CountUp } from "./count-up";
import { statTiles, trustChips } from "./trust-helpers";

const copy = landingCopy.trust;

/** Dot colours cycled across the marquee chips. */
const dots = [
  "bg-[#5b5ff0]",
  "bg-[#e8603f]",
  "bg-[#119c66]",
  "bg-[#d63a74]",
  "bg-[#2b7de9]",
  "bg-[#c98a00]",
];

/** Icon and colour per stat tile, keyed like `statTiles`. */
const statStyle: Record<string, { icon: LucideIcon; tile: string; glow: string; text: string }> = {
  creators: {
    icon: Users,
    tile: "bg-[#eef0ff] text-[#5b5ff0] dark:bg-[#5b5ff0]/15 dark:text-[#a5a8ff]",
    glow: "from-[#eef0ff]",
    text: "from-[#4f46e5] to-[#7c3aed]",
  },
  businesses: {
    icon: Building2,
    tile: "bg-[#e3f7ee] text-[#119c66] dark:bg-[#119c66]/15 dark:text-[#5ad6a3]",
    glow: "from-[#e3f7ee]",
    text: "from-[#0f8a5a] to-[#14b8a6]",
  },
  jobsPosted: {
    icon: Briefcase,
    tile: "bg-[#ffede4] text-[#e8603f] dark:bg-[#e8603f]/15 dark:text-[#ff9a80]",
    glow: "from-[#ffede4]",
    text: "from-[#e8603f] to-[#f59e0b]",
  },
};

/** Grid columns for the number of tiles that have something to show. */
const statCols: Record<number, string> = {
  1: "lg:grid-cols-1",
  2: "lg:grid-cols-2",
  3: "lg:grid-cols-3",
  4: "lg:grid-cols-4",
};

/**
 * "Trusted by businesses in" + a slow marquee of city and category chips (CSS animation,
 * paused on hover, static under reduced motion), then four live counters that count up on
 * first view. Counters only render when the stats endpoint answered: no made-up numbers,
 * and a counter still at zero is left out rather than shown as "0".
 */
export async function TrustSection() {
  const [lookups, stats] = await Promise.all([getLookups(), getPublicStats()]);
  const chips = trustChips(lookups);
  const tiles = stats ? statTiles(stats).filter((tile) => tile.value > 0) : [];
  return (
    <section
      aria-label={copy.statsLabel}
      className="mx-auto max-w-400 px-4 pt-12 lg:w-[92%] lg:px-0 lg:pt-16"
    >
      <div className="flex items-center justify-center gap-4">
        <span
          aria-hidden="true"
          className="h-px w-12 bg-linear-to-r from-transparent to-border-strong sm:w-24"
        />
        <p className="inline-flex items-center gap-2 text-[12px] font-bold tracking-[0.14em] text-muted-foreground uppercase">
          <Sparkles className="size-3.5 text-coral-500" aria-hidden="true" />
          {copy.label}
        </p>
        <span
          aria-hidden="true"
          className="h-px w-12 bg-linear-to-l from-transparent to-border-strong sm:w-24"
        />
      </div>
      <div
        className="group/marquee relative mt-4 overflow-hidden [mask-image:linear-gradient(90deg,transparent,black_10%,black_90%,transparent)]"
        aria-label={copy.marqueeLabel}
        role="list"
      >
        {/* The track holds the list twice and slides by one copy; the second copy is decorative. */}
        <div className="flex w-max gap-2 group-hover/marquee:[animation-play-state:paused] motion-safe:animate-marquee-slow">
          {[0, 1].map((copyIndex) => (
            <div
              key={copyIndex}
              aria-hidden={copyIndex === 1 || undefined}
              className="flex shrink-0 gap-2 pr-2"
            >
              {chips.map((chip, index) => (
                <span
                  key={chip}
                  role={copyIndex === 0 ? "listitem" : undefined}
                  className="inline-flex h-9 items-center gap-2 rounded-pill border border-border/80 bg-muted/50 px-4 text-[13px] font-medium whitespace-nowrap text-foreground/80 transition-colors hover:border-accent-300 hover:bg-accent-50 hover:text-accent-800"
                >
                  <span
                    aria-hidden="true"
                    className={cn("size-1.5 rounded-full", dots[index % dots.length])}
                  />
                  {chip}
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {tiles.length > 0 ? (
        <dl className={cn("mt-10 grid grid-cols-2 gap-4", statCols[tiles.length])}>
          {tiles.map((tile) => {
            const style = statStyle[tile.key];
            const Icon = style?.icon ?? Users;
            return (
              <div
                key={tile.key}
                className="group/stat relative isolate flex flex-col overflow-hidden rounded-2xl border border-border/80 bg-card p-5 transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-[0_20px_40px_-20px_rgb(49_46_129/0.35)] sm:p-6"
              >
                <div
                  aria-hidden="true"
                  className={cn(
                    "absolute inset-0 -z-10 bg-linear-to-br to-transparent to-60% opacity-70 dark:opacity-0",
                    style?.glow,
                  )}
                />
                <div
                  aria-hidden="true"
                  className="absolute -right-6 -bottom-8 -z-10 opacity-[0.06] transition-transform duration-500 group-hover/stat:scale-110 group-hover/stat:-rotate-6"
                >
                  <Icon className="size-32" />
                </div>
                <span
                  aria-hidden="true"
                  className={cn(
                    "grid size-10 place-items-center rounded-xl transition-transform duration-300 group-hover/stat:scale-110",
                    style?.tile,
                  )}
                >
                  <Icon className="size-5" />
                </span>
                <dd
                  className={cn(
                    "mt-4 bg-linear-to-r bg-clip-text font-display text-[30px] leading-10 font-extrabold tracking-[-0.02em] text-transparent tabular-nums sm:text-[38px] sm:leading-12",
                    style?.text,
                  )}
                >
                  <CountUp value={tile.value} format={tile.format} className="inline-block" />
                </dd>
                <dt className="mt-1 text-[13px] font-semibold text-muted-foreground">
                  {tile.label}
                </dt>
              </div>
            );
          })}
        </dl>
      ) : null}
      {tiles.length > 0 && stats?.asOf ? (
        <p className="mt-4 text-center text-[12px] text-muted-foreground">
          {copy.updated(formatISTDate(stats.asOf))}
        </p>
      ) : null}
    </section>
  );
}
