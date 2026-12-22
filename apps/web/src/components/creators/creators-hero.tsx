"use client";

import { formatFollowers, type PublicCreatorListItem } from "@aurevia/shared";
import { ArrowRight, BadgeCheck, MapPin, Pause, Play, Sparkles } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";

import { env } from "@/config/env";
import { cn } from "@/lib/utils";

/*
 * Creators directory hero. The spotlight card cycles through the creators with photos:
 * each one slides in while the last fades, and a thin bar shows the time left. The
 * backdrop is a dark-to-violet wash with soft drifting glows; niche chips link straight
 * into the filtered directory. Everything
 * freezes under reduced motion, and the card is a plain link to the current creator.
 */

const SPOTLIGHT_MS = 5000;
const unoptimized = env.NEXT_PUBLIC_APP_ENV === "development";

const REDUCED = "(prefers-reduced-motion: reduce)";
const subscribeReduced = (onChange: () => void) => {
  if (typeof window.matchMedia !== "function") return () => {};
  const query = window.matchMedia(REDUCED);
  query.addEventListener("change", onChange);
  return () => {
    query.removeEventListener("change", onChange);
  };
};
const getReduced = () =>
  typeof window.matchMedia === "function" && window.matchMedia(REDUCED).matches;

export interface CreatorsHeroProps {
  /** Creators with a photo, in the order they should be featured. */
  spotlight: PublicCreatorListItem[];
  total: number;
}

export function CreatorsHero({ spotlight, total }: CreatorsHeroProps) {
  const reduced = useSyncExternalStore(subscribeReduced, getReduced, () => true);
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const count = spotlight.length;
  const playing = count > 1 && !reduced && !paused && !hovered;

  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => {
      setActive((index) => (index + 1) % count);
    }, SPOTLIGHT_MS);
    return () => {
      window.clearTimeout(timer);
    };
  }, [playing, active, count]);

  const faces = spotlight.slice(0, 5);
  const stagger = (step: number) => ({ animationDelay: `${step * 90}ms` });
  // Quick filters: the distinct niches among the featured creators.
  const niches = [
    ...new Set(spotlight.flatMap((creator) => [...creator.types, ...creator.categories])),
  ]
    .filter((niche) => niche.toLowerCase() !== "other")
    .slice(0, 5);
  const cities = [...new Set(spotlight.map((creator) => creator.city).filter(Boolean))].length;

  return (
    <section className="relative px-4 lg:px-0">
      <div className="relative isolate mx-auto max-w-400 overflow-hidden rounded-b-3xl text-white lg:w-[92%] lg:rounded-3xl lg:shadow-[0_24px_60px_-30px_rgb(49_46_129/0.45)] dark:lg:shadow-none">
        <Backdrop reduced={reduced} />

        <div className="grid items-center gap-12 px-5 pt-12 pb-14 sm:px-10 sm:pt-16 lg:grid-cols-[1fr_0.85fr] lg:gap-16 lg:px-14 lg:pt-16 lg:pb-16">
          <div>
            <span
              className="inline-flex animate-fade-up items-center gap-2 rounded-pill border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold tracking-wide text-white/90 uppercase backdrop-blur"
              style={stagger(0)}
            >
              <Sparkles className="text-coral-300 size-3.5" aria-hidden="true" /> The creator
              collective
            </span>
            <h1
              className="mt-6 max-w-2xl animate-fade-up font-display text-[clamp(2.4rem,4.2vw,4.25rem)] leading-[1.03] font-extrabold tracking-[-0.02em] text-balance"
              style={stagger(1)}
            >
              Find a voice that{" "}
              <span className="text-gradient-brand pr-1 font-serif-accent font-semibold tracking-normal whitespace-nowrap italic">
                feels like
              </span>{" "}
              <span className="relative inline-block whitespace-nowrap">
                your brand.
                {/* Hand-drawn underline. */}
                <svg
                  aria-hidden="true"
                  viewBox="0 0 300 24"
                  fill="none"
                  preserveAspectRatio="none"
                  className="absolute -bottom-2 left-0 h-[0.32em] w-[92%] text-coral-400"
                >
                  <path
                    d="M4 16 C 70 6, 150 4, 296 12 M 30 20 C 110 13, 190 12, 270 17"
                    stroke="currentColor"
                    strokeWidth="5"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
            </h1>
            <p
              className="mt-5 max-w-xl animate-fade-up text-base leading-7 text-white/80 sm:text-lg"
              style={stagger(2)}
            >
              Discover local storytellers, makers, and tastemakers. A great collaboration starts
              with the right person.
            </p>

            {niches.length ? (
              <ul
                className="mt-6 flex animate-fade-up flex-wrap gap-2"
                style={stagger(3)}
                aria-label="Popular niches"
              >
                {niches.map((niche, index) => (
                  <li key={niche}>
                    <Link
                      href={`/creators?q=${encodeURIComponent(niche)}#explore`}
                      className="inline-flex h-8 items-center gap-2 rounded-pill border border-white/15 bg-white/10 px-3 text-[13px] font-medium text-white/90 backdrop-blur transition hover:-translate-y-0.5 hover:border-white/40 hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                    >
                      <span
                        aria-hidden="true"
                        className={cn(
                          "size-1.5 rounded-full",
                          NICHE_DOTS[index % NICHE_DOTS.length],
                        )}
                      />
                      {niche}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : null}

            <div
              className="mt-8 flex animate-fade-up flex-wrap items-center gap-x-6 gap-y-4"
              style={stagger(4)}
            >
              <a
                href="#explore"
                className="group inline-flex h-12 items-center gap-2 rounded-xl bg-linear-to-r from-accent-500 via-violet-500 to-coral-500 px-6 text-sm font-semibold text-white shadow-[0_14px_30px_-12px_rgb(124_58_237/0.8)] transition hover:-translate-y-0.5 hover:shadow-[0_18px_36px_-12px_rgb(124_58_237/0.9)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                Explore creators
                <ArrowRight
                  className="size-4 transition-transform group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </a>
              {faces.length ? (
                <div className="flex items-center gap-3">
                  <div className="flex -space-x-3">
                    {faces.map((creator) => (
                      <span
                        key={creator.username}
                        className="relative size-10 overflow-hidden rounded-full bg-white/20 ring-2 ring-[#2b2a6e]"
                      >
                        <Image
                          src={creator.avatarUrl ?? ""}
                          alt=""
                          fill
                          unoptimized={unoptimized}
                          sizes="40px"
                          className="object-cover"
                        />
                      </span>
                    ))}
                  </div>
                  <p className="text-sm leading-5 text-white/75">
                    <span className="font-display text-lg font-bold text-white">{total}</span>{" "}
                    creators ready to collaborate
                    {cities > 1 ? (
                      <span className="block text-xs text-white/60">across {cities}+ cities</span>
                    ) : null}
                  </p>
                </div>
              ) : null}
            </div>
          </div>

          {count ? (
            <div
              className="relative animate-fade-up lg:pr-4"
              style={stagger(2)}
              onPointerEnter={(event) => event.pointerType === "mouse" && setHovered(true)}
              onPointerLeave={(event) => event.pointerType === "mouse" && setHovered(false)}
            >
              {/* Handwritten note pointing at the spotlight card. */}
              <p
                aria-hidden="true"
                className="text-coral-200 absolute -top-12 -left-10 z-10 hidden -rotate-6 items-end gap-1 font-hand text-[26px] leading-none lg:flex"
              >
                handpicked for you
                <svg
                  viewBox="0 0 60 50"
                  fill="none"
                  className="text-coral-200 mb-[-18px] size-12"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M4 8 C 30 4, 48 18, 46 42" />
                  <path d="M38 34 L 46 43 L 53 33" />
                </svg>
              </p>
              <div className="relative">
                <div className="relative rounded-[2rem] p-0 shadow-2xl ring-1 shadow-indigo-950/40 ring-white/20">
                  <div className="relative aspect-[4/3] overflow-hidden rounded-[2rem] bg-indigo-950 sm:aspect-[5/4]">
                    {spotlight.map((creator, index) => {
                      const selected = index === active;
                      return (
                        <Link
                          key={creator.username}
                          href={`/c/${creator.username}`}
                          aria-label={`View ${creator.displayName}'s profile`}
                          tabIndex={selected ? 0 : -1}
                          inert={!selected}
                          className={cn(
                            "group absolute inset-0 transition-[opacity,translate] duration-700 ease-out-soft focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white",
                            selected ? "translate-x-0 opacity-100" : "translate-x-6 opacity-0",
                          )}
                        >
                          <SpotlightImage creator={creator} priority={index === 0} />
                          <div className="absolute inset-0 bg-linear-to-t from-slate-950/80 via-slate-950/5 to-transparent" />
                          <span className="absolute top-4 left-4 inline-flex items-center gap-1.5 rounded-pill bg-white/90 px-3 py-1.5 text-xs font-semibold text-slate-900 shadow-sm backdrop-blur">
                            <span className="relative flex size-2">
                              <span className="absolute inset-0 animate-ping rounded-full bg-coral-400 opacity-70 motion-reduce:hidden" />
                              <span className="relative size-2 rounded-full bg-coral-500" />
                            </span>
                            Creator spotlight
                          </span>
                          <div className="absolute inset-x-3 bottom-3 rounded-2xl border border-white/15 bg-slate-950/45 p-4 text-white backdrop-blur-md sm:inset-x-4 sm:bottom-4 sm:p-5">
                            <p className="flex flex-wrap items-center gap-2 text-xs font-medium text-white/80">
                              <span className="rounded-pill bg-white/15 px-2 py-0.5">
                                {creator.types[0] ?? creator.categories[0] ?? "Creator"}
                              </span>
                              {creator.city ? (
                                <span className="inline-flex items-center gap-1">
                                  <MapPin className="size-3.5" aria-hidden="true" />
                                  {creator.city}
                                </span>
                              ) : null}
                            </p>
                            <div className="mt-1.5 flex items-end justify-between gap-4">
                              <div className="min-w-0">
                                <h2 className="flex items-center gap-2 font-display text-2xl font-bold sm:text-3xl">
                                  <span className="truncate">{creator.displayName}</span>
                                  {creator.isVerified ? (
                                    <BadgeCheck
                                      className="size-6 shrink-0 fill-sky-500 text-white"
                                      aria-label="Verified"
                                    />
                                  ) : null}
                                </h2>
                                <p className="mt-0.5 text-sm text-white/70">
                                  {formatFollowers(creator.totalFollowers)} followers
                                </p>
                              </div>
                              <span className="flex h-11 shrink-0 items-center gap-2 rounded-pill bg-white px-4 text-sm font-semibold text-slate-900 transition group-hover:gap-3">
                                <span className="hidden sm:inline">View profile</span>
                                <ArrowRight className="size-4" aria-hidden="true" />
                              </span>
                            </div>
                          </div>
                        </Link>
                      );
                    })}

                    {playing ? (
                      <span
                        key={active}
                        aria-hidden="true"
                        className="absolute inset-x-8 top-1.5 h-0.5 origin-left animate-grow-x rounded-full bg-white/70"
                        style={{ animationDuration: `${SPOTLIGHT_MS}ms` }}
                      />
                    ) : null}
                  </div>
                </div>
              </div>

              {count > 1 ? (
                <div className="mt-5 flex items-center justify-between gap-3">
                  <div className="flex gap-2" role="tablist" aria-label="Spotlight creators">
                    {spotlight.map((creator, index) => (
                      <button
                        key={creator.username}
                        type="button"
                        role="tab"
                        aria-selected={index === active}
                        aria-label={creator.displayName}
                        onClick={() => {
                          setActive(index);
                        }}
                        className={cn(
                          "relative size-10 overflow-hidden rounded-full ring-2 transition duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white",
                          index === active
                            ? "ring-coral-300 scale-110"
                            : "opacity-60 ring-white/30 hover:opacity-100",
                        )}
                      >
                        <SpotlightImage creator={creator} sizes="40px" />
                      </button>
                    ))}
                  </div>
                  {!reduced ? (
                    <button
                      type="button"
                      onClick={() => {
                        setPaused((value) => !value);
                      }}
                      aria-label={paused ? "Play spotlight" : "Pause spotlight"}
                      className="flex size-10 shrink-0 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white backdrop-blur transition hover:bg-white hover:text-slate-900"
                    >
                      {paused ? (
                        <Play className="size-4" aria-hidden="true" />
                      ) : (
                        <Pause className="size-4" aria-hidden="true" />
                      )}
                    </button>
                  ) : null}
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}

const NICHE_DOTS = ["bg-coral-400", "bg-sky-400", "bg-emerald-400", "bg-amber-400", "bg-pink-400"];

function SpotlightImage({
  creator,
  priority = false,
  sizes = "(max-width: 1024px) 100vw, 40vw",
}: {
  creator: PublicCreatorListItem;
  priority?: boolean;
  sizes?: string;
}) {
  const src = creator.avatarUrl ?? creator.coverUrl ?? "";
  return (
    <Image
      src={src}
      alt=""
      fill
      unoptimized={unoptimized}
      sizes={sizes}
      className="object-cover transition-transform duration-700 group-hover:scale-105"
      preload={priority}
    />
  );
}

/** Dark-to-violet wash with a few slow drifting glows and light grain. */
function Backdrop({ reduced }: { reduced: boolean }) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      {/* Dark-to-light wash, matching the landing hero. */}
      <div className="absolute inset-0 bg-linear-to-br from-[#161436] via-[#2b2a6e] via-45% to-[#6d4bd8]" />
      <div
        className={cn(
          "absolute -top-40 right-[-10%] size-[560px] rounded-full bg-coral-500/30 blur-3xl",
          !reduced && "animate-drift",
        )}
      />
      <div
        className={cn(
          "absolute -bottom-48 left-[-12%] size-[520px] rounded-full bg-sky-500/25 blur-3xl",
          !reduced && "animate-drift",
        )}
        style={{ animationDelay: "-7s", animationDirection: "reverse" }}
      />
      <div
        className={cn(
          "absolute top-1/3 left-1/3 size-[360px] rounded-full bg-violet-400/25 blur-3xl",
          !reduced && "animate-drift",
        )}
        style={{ animationDelay: "-13s" }}
      />

      {/* Fine diagonal hatching across the top, fading down. */}
      <div className="absolute inset-0 bg-[repeating-linear-gradient(135deg,rgb(255_255_255/0.045)_0_1px,transparent_1px_14px)] [mask-image:linear-gradient(to_bottom,black,transparent_55%)]" />
      {/* Dot grid on the text side, fading out towards the card. */}
      <div className="absolute inset-y-0 left-0 w-2/3 bg-[radial-gradient(rgb(255_255_255/0.35)_1px,transparent_1px)] [mask-image:radial-gradient(ellipse_at_top_left,black,transparent_70%)] bg-size-[22px_22px] opacity-60" />
      {/* Concentric rings behind the spotlight card. */}
      <div className="absolute top-1/2 right-[12%] hidden -translate-y-1/2 lg:block">
        {[720, 560, 400].map((size) => (
          <span
            key={size}
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/[0.07]"
            style={{ width: size, height: size }}
          />
        ))}
      </div>
      {/* Contour lines along the bottom edge. */}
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
