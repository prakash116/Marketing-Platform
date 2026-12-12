import { formatFollowers, formatINRCompact, type CreatorSearchCard } from "@aurevia/shared";
import { BadgeCheck, MapPin, Star } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { env } from "@/config/env";
import { cn } from "@/lib/utils";

import { creatorCardCopy as copy } from "./copy";

import type { Route } from "next";
import type { ReactNode } from "react";

const unoptimized = env.NEXT_PUBLIC_APP_ENV === "development";

const AVAILABILITY_DOT: Record<CreatorSearchCard["availability"], string> = {
  OPEN: "bg-success",
  BUSY: "bg-warning",
  NOT_AVAILABLE: "bg-muted-foreground",
};

/**
 * A creator in a list or carousel: avatar, name, verified, niche, city, followers, starting
 * price, rating and availability. The whole card links to the public portfolio; `actions`
 * (shortlist, invite, offer…) render below and stay outside that link.
 */
export function CreatorCard({
  creator,
  actions,
  corner,
  className,
}: {
  creator: CreatorSearchCard;
  actions?: ReactNode;
  /** Top-right control outside the card link (e.g. a select checkbox). */
  corner?: ReactNode;
  className?: string;
}) {
  const name = creator.displayName ?? creator.username ?? copy.unnamed;
  const href = creator.username ? (`/c/${creator.username}` as Route) : null;
  const body = (
    <>
      <div className={cn("flex items-start gap-3", corner ? "pr-8" : undefined)}>
        <span className="relative size-14 shrink-0 overflow-hidden rounded-full bg-primary-soft">
          {creator.avatarUrl ? (
            <Image
              src={creator.avatarUrl}
              alt=""
              fill
              sizes="56px"
              unoptimized={unoptimized}
              className="object-cover"
            />
          ) : (
            <span className="flex size-full items-center justify-center font-display text-[20px] font-bold text-primary-soft-foreground">
              {name.slice(0, 1)}
            </span>
          )}
        </span>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1 text-[15px] leading-5 font-semibold text-foreground">
            <span className="truncate">{name}</span>
            {creator.isVerified ? (
              <BadgeCheck className="size-4 shrink-0 text-primary" aria-label={copy.verified} />
            ) : null}
          </p>
          {creator.niches.length > 0 ? (
            <p className="truncate text-[12px] text-muted-foreground">
              {creator.niches.join(" · ")}
            </p>
          ) : null}
          {creator.city ? (
            <p className="mt-0.5 flex items-center gap-1 text-[12px] text-muted-foreground">
              <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{creator.city.name}</span>
            </p>
          ) : null}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[12px]">
        <p className="font-semibold text-foreground tabular-nums">
          {copy.followers(formatFollowers(creator.totalFollowers))}
        </p>
        <p className="text-right font-semibold text-foreground tabular-nums">
          {creator.startingPricePaise !== null
            ? copy.from(formatINRCompact(creator.startingPricePaise))
            : copy.noRates}
        </p>
        <p className="flex items-center gap-1 text-muted-foreground">
          {creator.rating ? (
            <span
              className="inline-flex items-center gap-1"
              aria-label={copy.ratingLabel(creator.rating.average.toFixed(1), creator.rating.count)}
            >
              <Star className="size-3.5 fill-warning text-warning" aria-hidden="true" />
              <span aria-hidden="true">
                {creator.rating.average.toFixed(1)} ({creator.rating.count})
              </span>
            </span>
          ) : (
            copy.noRating
          )}
        </p>
        <p className="flex items-center justify-end gap-1.5 text-muted-foreground">
          <span
            className={cn("size-2 rounded-full", AVAILABILITY_DOT[creator.availability])}
            aria-hidden="true"
          />
          {copy.availability[creator.availability]}
        </p>
      </div>
    </>
  );

  return (
    <article
      className={cn(
        "relative flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 transition duration-200 hover:border-primary-border hover:shadow-md",
        className,
      )}
    >
      {href ? (
        <Link
          href={href}
          className="flex flex-col gap-3 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {body}
        </Link>
      ) : (
        <div className="flex flex-col gap-3">{body}</div>
      )}
      {corner ? <div className="absolute top-3 right-3">{corner}</div> : null}
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </article>
  );
}
