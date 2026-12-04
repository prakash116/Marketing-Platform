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
 * backdrop is a slow drift of soft blobs and a dotted grid lit by the mouse. Everything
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

  return (
    <section className="relative isolate overflow-hidden border-b border-border bg-primary-soft px-4 py-14 sm:py-20 lg:px-8 lg:py-24">
      <Backdrop reduced={reduced} />

      <div className="mx-auto grid max-w-320 items-center gap-12 lg:grid-cols-[1fr_0.82fr] lg:gap-20">
        <div>
          <span
            className="inline-flex animate-fade-up items-center gap-2 rounded-full border border-primary-border bg-card/80 px-3 py-1.5 text-xs font-semibold text-primary-soft-foreground backdrop-blur"
            style={stagger(0)}
          >
            <Sparkles className="size-3.5" aria-hidden="true" /> The creator collective
          </span>
          <h1
            className="mt-6 max-w-2xl animate-fade-up font-display text-[clamp(2.75rem,5.3vw,5.5rem)] leading-[1.02] font-bold tracking-tight text-foreground"
            style={stagger(1)}
          >
            Find a voice that <span className="text-primary">feels like your brand.</span>
          </h1>
          <p
            className="mt-6 max-w-xl animate-fade-up text-base leading-7 text-text-secondary sm:text-lg"
            style={stagger(2)}
          >
            Discover local storytellers, makers, and tastemakers. A great collaboration starts with
            the right person.
          </p>
          <div
            className="mt-8 flex animate-fade-up flex-wrap items-center gap-4"
            style={stagger(3)}
          >
            <a
              href="#explore"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              Explore creators <ArrowRight className="size-4" aria-hidden="true" />
            </a>
            {faces.length ? (
              <div className="flex items-center gap-3">
                <div className="flex -space-x-3">
                  {faces.map((creator) => (
                    <span
                      key={creator.username}
                      className="relative size-10 overflow-hidden rounded-full bg-primary-soft ring-2 ring-background"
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
                <p className="text-sm text-text-secondary">
                  <span className="font-bold text-foreground">{total}</span> creators ready to
                  collaborate
                </p>
              </div>
            ) : null}
          </div>
        </div>

        {count ? (
          <div
            className="relative animate-fade-up"
            style={stagger(2)}
            onPointerEnter={(event) => event.pointerType === "mouse" && setHovered(true)}
            onPointerLeave={(event) => event.pointerType === "mouse" && setHovered(false)}
          >
            {/* Stacked cards behind the spotlight give it depth; they carry the next photos. */}
            {[2, 1].map((offset) => {
              const creator = spotlight[(active + offset) % count];
              return creator && count > offset ? (
                <div
                  key={offset}
                  aria-hidden="true"
                  className="absolute inset-0 overflow-hidden rounded-[2rem] bg-primary/40 shadow-xl transition-transform duration-700 ease-out-soft"
                  style={{
                    transform: `translate(${offset * 14}px, ${offset * -14}px) scale(${1 - offset * 0.04})`,
                    opacity: 1 - offset * 0.3,
                  }}
                >
                  <SpotlightImage creator={creator} />
                </div>
              ) : null;
            })}

            <div className="relative aspect-[4/3] overflow-hidden rounded-[2rem] bg-primary shadow-2xl shadow-primary/20 sm:aspect-[5/4]">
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
                      "group absolute inset-0 transition-[opacity,translate] duration-700 ease-out-soft focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring",
                      selected ? "translate-x-0 opacity-100" : "translate-x-6 opacity-0",
                    )}
                  >
                    <SpotlightImage creator={creator} priority={index === 0} />
                    <div className="absolute inset-0 bg-linear-to-t from-slate-950/85 via-slate-950/10 to-transparent" />
                    <span className="absolute top-5 left-5 inline-flex items-center gap-1.5 rounded-full bg-white/85 px-3 py-1.5 text-xs font-semibold text-slate-900 backdrop-blur">
                      Creator spotlight
                    </span>
                    <div className="absolute inset-x-0 bottom-0 p-6 text-white sm:p-8">
                      <p className="flex flex-wrap items-center gap-x-2 text-sm font-medium text-white/80">
                        {creator.types[0] ?? creator.categories[0] ?? "Creator"}
                        {creator.city ? (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="size-3.5" aria-hidden="true" />
                            {creator.city}
                          </span>
                        ) : null}
                      </p>
                      <div className="mt-1 flex items-end justify-between gap-4">
                        <div className="min-w-0">
                          <h2 className="flex items-center gap-2 font-display text-2xl font-bold sm:text-4xl">
                            <span className="truncate">{creator.displayName}</span>
                            {creator.isVerified ? (
                              <BadgeCheck
                                className="size-6 shrink-0 text-white/90"
                                aria-label="Verified"
                              />
                            ) : null}
                          </h2>
                          <p className="mt-1 text-sm text-white/75">
                            {formatFollowers(creator.totalFollowers)} followers
                          </p>
                        </div>
                        <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-white/15 backdrop-blur transition group-hover:bg-white group-hover:text-slate-900">
                          <ArrowRight className="size-5" aria-hidden="true" />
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
                  className="absolute inset-x-8 bottom-3 h-0.5 origin-left animate-grow-x rounded-full bg-white/60"
                  style={{ animationDuration: `${SPOTLIGHT_MS}ms` }}
                />
              ) : null}
            </div>

            {count > 1 ? (
              <div className="mt-4 flex items-center justify-between">
                <div className="flex gap-1.5" role="tablist" aria-label="Spotlight creators">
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
                        "h-2 rounded-full transition-[width,background-color] duration-300",
                        index === active
                          ? "w-8 bg-primary"
                          : "w-2 bg-primary/30 hover:bg-primary/60",
                      )}
                    />
                  ))}
                </div>
                {!reduced ? (
                  <button
                    type="button"
                    onClick={() => {
                      setPaused((value) => !value);
                    }}
                    aria-label={paused ? "Play spotlight" : "Pause spotlight"}
                    className="flex size-9 items-center justify-center rounded-full text-text-secondary transition hover:bg-card hover:text-foreground"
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
    </section>
  );
}

function SpotlightImage({
  creator,
  priority = false,
}: {
  creator: PublicCreatorListItem;
  priority?: boolean;
}) {
  const src = creator.avatarUrl ?? creator.coverUrl ?? "";
  return (
    <Image
      src={src}
      alt=""
      fill
      unoptimized={unoptimized}
      sizes="(max-width: 1024px) 100vw, 40vw"
      className="object-cover transition-transform duration-700 group-hover:scale-105"
      priority={priority}
    />
  );
}

/** Drifting colour blobs and a dotted grid that brightens around the mouse. */
function Backdrop({ reduced }: { reduced: boolean }) {
  const [spot, setSpot] = useState({ x: 70, y: 40 });

  useEffect(() => {
    if (reduced || !window.matchMedia("(hover: hover)").matches) return;
    let frame = 0;
    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        setSpot({
          x: (event.clientX / window.innerWidth) * 100,
          y: (event.clientY / window.innerHeight) * 100,
        });
      });
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
    };
  }, [reduced]);

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <div
        className={cn(
          "absolute -top-40 right-[-10%] size-[560px] rounded-full bg-primary/15 blur-3xl",
          !reduced && "animate-drift",
        )}
      />
      <div
        className={cn(
          "absolute -bottom-48 left-[-12%] size-[520px] rounded-full bg-accent/12 blur-3xl",
          !reduced && "animate-drift",
        )}
        style={{ animationDelay: "-7s", animationDirection: "reverse" }}
      />
      <div
        className={cn(
          "absolute top-1/3 left-1/3 size-[360px] rounded-full bg-success/10 blur-3xl",
          !reduced && "animate-drift",
        )}
        style={{ animationDelay: "-13s" }}
      />
      {/* Dotted grid, visible only in a soft circle around the pointer. */}
      <div
        className="absolute inset-0 bg-[radial-gradient(var(--color-primary)_1.2px,transparent_1.2px)] [background-size:28px_28px] opacity-25 transition-[mask-position] duration-300"
        style={{
          maskImage: `radial-gradient(360px circle at ${spot.x}% ${spot.y}%, black, transparent 70%)`,
          WebkitMaskImage: `radial-gradient(360px circle at ${spot.x}% ${spot.y}%, black, transparent 70%)`,
        }}
      />
    </div>
  );
}
