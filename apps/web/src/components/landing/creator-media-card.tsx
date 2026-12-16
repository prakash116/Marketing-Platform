import { formatFollowers, formatINRCompact, type CreatorSearchCard } from "@aurevia/shared";
import { MapPin, Star } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { landingCopy } from "@/app/(marketing)/copy";
import { env } from "@/config/env";

import type { Route } from "next";

const copy = landingCopy.hero.featured;
const unoptimized = env.NEXT_PUBLIC_APP_ENV === "development";

/**
 * 4:5 photo card for a featured creator: glass follower pill, name with rating, starting
 * price and city. The whole card links to the portfolio. `priority` only on the first card
 * (it is the hero's largest image).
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
  const body = (
    <>
      <div className="relative aspect-[4/5] w-full overflow-hidden bg-accent-800">
        {creator.avatarUrl ? (
          <Image
            src={creator.avatarUrl}
            alt=""
            fill
            priority={priority}
            unoptimized={unoptimized}
            sizes="(min-width: 1024px) 270px, (min-width: 640px) 45vw, 70vw"
            className="object-cover transition-transform duration-400 ease-expo group-hover:scale-[1.04]"
          />
        ) : null}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-1/2 bg-linear-to-t from-black/70 to-transparent"
        />
        <span
          className="absolute top-3 left-3 rounded-pill border border-white/30 bg-white/20 px-2.5 py-1 text-[12px] font-semibold text-white backdrop-blur-md"
          aria-label={copy.followers(formatFollowers(creator.totalFollowers))}
        >
          {formatFollowers(creator.totalFollowers)}
        </span>
        <div className="absolute inset-x-0 bottom-0 p-3 text-white">
          <p className="flex items-center gap-1.5 text-[15px] leading-5 font-semibold">
            <span className="truncate">{name}</span>
            {creator.rating ? (
              <span
                className="inline-flex shrink-0 items-center gap-0.5 text-[12px] font-semibold"
                aria-label={copy.rating(creator.rating.average.toFixed(1))}
              >
                <Star className="size-3.5 fill-coral-400 text-coral-400" aria-hidden="true" />
                {creator.rating.average.toFixed(1)}
              </span>
            ) : null}
          </p>
          <p className="mt-0.5 flex items-center justify-between gap-2 text-[11px] text-white/80 sm:text-[12px]">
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
        </div>
      </div>
    </>
  );
  const className =
    "group block overflow-hidden rounded-2xl bg-accent-800 shadow-card transition-[transform,box-shadow] duration-250 ease-expo hover:-translate-y-1 hover:shadow-card-hover focus-visible:ring-2 focus-visible:ring-white/80 focus-visible:ring-offset-2 focus-visible:ring-offset-surface-dark focus-visible:outline-none";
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
    <div className="aspect-[4/5] w-full overflow-hidden rounded-2xl bg-white/10">
      <div className="size-full animate-shimmer bg-shimmer" />
    </div>
  );
}
