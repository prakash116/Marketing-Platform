import { formatFollowers, formatINRCompact, type CreatorSearchCard } from "@aurevia/shared";
import { ArrowUpRight, BadgeCheck, MapPin, Star, Users } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { landingCopy } from "@/app/(marketing)/copy";
import { env } from "@/config/env";

import type { Route } from "next";

const copy = landingCopy.hero.featured;
const unoptimized = env.NEXT_PUBLIC_APP_ENV === "development";

/** Small brand mark for the creator's main platform, top-right of the photo. */
function PlatformMark({ platform }: { platform: CreatorSearchCard["primaryPlatform"] }) {
  if (platform === "INSTAGRAM") {
    return (
      <span className="grid size-7 place-items-center rounded-full bg-linear-to-br from-[#feda75] via-[#d62976] to-[#4f5bd5] shadow-md ring-2 ring-white/40">
        <svg viewBox="0 0 24 24" aria-hidden="true" className="size-3.5 text-white">
          <rect
            x="3"
            y="3"
            width="18"
            height="18"
            rx="5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
          />
          <circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" strokeWidth="2.2" />
          <circle cx="17.5" cy="6.5" r="1.3" fill="currentColor" />
        </svg>
      </span>
    );
  }
  if (platform === "YOUTUBE") {
    return (
      <span className="grid size-7 place-items-center rounded-full bg-[#ff0000] shadow-md ring-2 ring-white/40">
        <svg viewBox="0 0 24 24" aria-hidden="true" className="size-3.5">
          <path d="M9 7.5v9l7.5-4.5z" fill="#fff" />
        </svg>
      </span>
    );
  }
  return null;
}

/**
 * 4:5 photo card for a featured creator. A gradient frame lights up on hover; the photo
 * carries a glass follower pill, the platform mark and a niche tag; a frosted panel at the
 * bottom holds name, rating, verified tick, starting price and city, and a "View profile"
 * row slides up on hover. The whole card links to the portfolio. `priority` only on the
 * first card (it is the hero's largest image).
 */
export function CreatorMediaCard({
  creator,
  priority = false,
}: {
  creator: CreatorSearchCard;
  priority?: boolean;
}) {
  const name = creator.displayName ?? creator.username ?? "";
  const href = creator.username ? (`/c/${creator.username}` as Route) : null;
  const niche = creator.niches[0];
  const body = (
    <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[calc(1.25rem-2px)] bg-accent-800">
      {creator.avatarUrl ? (
        <Image
          src={creator.avatarUrl}
          alt=""
          fill
          preload={priority}
          unoptimized={unoptimized}
          sizes="(min-width: 1024px) 270px, (min-width: 640px) 45vw, 70vw"
          className="object-cover transition-transform duration-700 ease-expo group-hover:scale-[1.07]"
        />
      ) : null}
      {/* Top and bottom scrims, plus a brand tint that deepens on hover. */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-24 bg-linear-to-b from-black/35 to-transparent"
      />
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-3/5 bg-linear-to-t from-[#1e1b4b]/90 via-[#1e1b4b]/35 to-transparent transition-opacity duration-300 group-hover:opacity-100"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-linear-to-tr from-accent-600/0 to-coral-500/0 transition-colors duration-500 group-hover:from-accent-600/20 group-hover:to-coral-500/15"
      />

      <div className="absolute inset-x-3 top-3 flex items-start justify-between gap-2">
        <span
          className="inline-flex items-center gap-1 rounded-pill border border-white/30 bg-white/20 px-2.5 py-1 text-[12px] font-semibold text-white backdrop-blur-md"
          aria-label={copy.followers(formatFollowers(creator.totalFollowers))}
        >
          <Users className="size-3" aria-hidden="true" />
          {formatFollowers(creator.totalFollowers)}
        </span>
        <PlatformMark platform={creator.primaryPlatform} />
      </div>

      <div className="absolute inset-x-2 bottom-2 rounded-2xl border border-white/15 bg-white/10 p-3 text-white shadow-[0_8px_24px_-8px_rgb(0_0_0/0.5)] backdrop-blur-md transition-transform duration-300 ease-expo sm:group-hover:-translate-y-1">
        {niche ? (
          <span className="mb-1.5 inline-flex rounded-pill bg-white/90 px-2 py-0.5 text-[10px] font-bold tracking-wide text-accent-800 uppercase">
            {niche}
          </span>
        ) : null}
        <p className="flex items-center gap-1.5 text-[15px] leading-5 font-semibold">
          <span className="truncate">{name}</span>
          {creator.isVerified ? (
            <BadgeCheck
              className="size-4 shrink-0 fill-[#3b82f6] text-white"
              aria-label={copy.verified}
            />
          ) : null}
          {creator.rating ? (
            <span
              className="ml-auto inline-flex shrink-0 items-center gap-0.5 rounded-pill bg-black/25 px-1.5 py-0.5 text-[11px] font-semibold"
              aria-label={copy.rating(creator.rating.average.toFixed(1))}
            >
              <Star className="size-3 fill-[#ffc94d] text-[#ffc94d]" aria-hidden="true" />
              {creator.rating.average.toFixed(1)}
            </span>
          ) : null}
        </p>
        <p className="mt-1 flex items-center justify-between gap-2 text-[11px] text-white/80 sm:text-[12px]">
          {creator.startingPricePaise !== null ? (
            <span className="shrink-0 font-semibold whitespace-nowrap text-white">
              {copy.from(formatINRCompact(creator.startingPricePaise))}
            </span>
          ) : (
            <span />
          )}
          {creator.city ? (
            <span className="inline-flex min-w-0 items-center gap-1">
              <MapPin className="size-3 shrink-0" aria-hidden="true" />
              <span className="truncate">{creator.city.name}</span>
            </span>
          ) : null}
        </p>
        {href ? (
          <span
            aria-hidden="true"
            className="grid grid-rows-[0fr] opacity-0 transition-[grid-template-rows,opacity] duration-300 ease-expo sm:group-hover:grid-rows-[1fr] sm:group-hover:opacity-100 sm:group-focus-visible:grid-rows-[1fr] sm:group-focus-visible:opacity-100"
          >
            <span className="overflow-hidden">
              <span className="mt-2.5 flex items-center justify-between rounded-pill bg-white px-3 py-1.5 text-[12px] font-semibold text-accent-800">
                {copy.viewCta}
                <ArrowUpRight className="size-3.5" />
              </span>
            </span>
          </span>
        ) : null}
      </div>
    </div>
  );
  const className =
    "group block rounded-[1.25rem] bg-white/20 p-[2px] shadow-[0_18px_40px_-18px_rgb(30_27_75/0.55)] transition-[transform,box-shadow,background-color] duration-300 ease-expo hover:-translate-y-1.5 hover:bg-linear-to-br hover:from-accent-400 hover:via-[#c084fc] hover:to-coral-400 hover:shadow-[0_28px_50px_-18px_rgb(99_102_241/0.55)] focus-visible:ring-2 focus-visible:ring-accent-400 focus-visible:ring-offset-2 focus-visible:ring-offset-background focus-visible:outline-none dark:focus-visible:ring-white/80";
  return href ? (
    <Link href={href} prefetch={false} className={className}>
      <span className="sr-only">{copy.view(name)}</span>
      {body}
    </Link>
  ) : (
    <div className={className}>{body}</div>
  );
}

/** Same footprint as the card, with a shimmer, so the row never shifts while it streams in. */
export function CreatorMediaCardSkeleton() {
  return (
    <div className="aspect-[4/5] w-full overflow-hidden rounded-[1.25rem] bg-white/15 dark:bg-white/10">
      <div className="size-full animate-shimmer bg-shimmer" />
    </div>
  );
}
