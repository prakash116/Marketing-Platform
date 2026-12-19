import { landingCopy } from "@/app/(marketing)/copy";
import { getLookups, getPublicStats } from "@/lib/api/landing";

import { CountUp } from "./count-up";
import { statTiles, trustChips } from "./trust-helpers";

const copy = landingCopy.trust;

/**
 * "Trusted by businesses in" + a slow marquee of city and category chips (CSS animation,
 * paused on hover, static under reduced motion), then four live counters that count up on
 * first view. Counters only render when the stats endpoint answered: no made-up numbers.
 */
export async function TrustSection() {
  const [lookups, stats] = await Promise.all([getLookups(), getPublicStats()]);
  const chips = trustChips(lookups);
  return (
    <section aria-label={copy.statsLabel} className="mx-auto max-w-300 px-4 pt-12 lg:px-8 lg:pt-16">
      <p className="text-center text-[13px] font-semibold tracking-wide text-muted-foreground uppercase">
        {copy.label}
      </p>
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
              {chips.map((chip) => (
                <span
                  key={chip}
                  role={copyIndex === 0 ? "listitem" : undefined}
                  className="inline-flex h-9 items-center rounded-pill border border-border bg-card px-4 text-[13px] font-medium whitespace-nowrap text-text-secondary"
                >
                  {chip}
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {stats ? (
        <dl className="mt-10 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {statTiles(stats).map((tile) => (
            <div
              key={tile.key}
              className="rounded-2xl border border-border bg-card px-5 py-5 text-center shadow-card"
            >
              <dd className="font-display text-[32px] leading-10 font-extrabold tracking-[-0.02em] text-foreground tabular-nums sm:text-[40px] sm:leading-12">
                <CountUp value={tile.value} format={tile.format} className="inline-block" />
              </dd>
              <dt className="mt-1 text-[13px] font-medium text-muted-foreground">{tile.label}</dt>
            </div>
          ))}
        </dl>
      ) : null}
    </section>
  );
}
