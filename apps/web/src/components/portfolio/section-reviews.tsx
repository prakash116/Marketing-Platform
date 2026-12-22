import { format } from "date-fns";
import { Star } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { env } from "@/config/env";
import { cn } from "@/lib/utils";

import { connectionsCopy, reviewsCopy } from "./copy";
import { SectionHeading } from "./section-heading";

import type { SectionProps } from "./sections";
import type { Route } from "next";

const unoptimized = env.NEXT_PUBLIC_APP_ENV === "development";

/** Average + count up top, then the latest reviews from completed contracts. */
export function ReviewsSection({ profile }: SectionProps) {
  const rating = profile.stats.rating;
  return (
    <div>
      <SectionHeading
        sectionKey="reviews"
        aside={
          rating ? (
            <span className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-foreground">
              <Stars value={rating.average} />
              {rating.average.toFixed(1)}
              <span className="font-normal text-muted-foreground">
                · {reviewsCopy.count(rating.count)}
              </span>
            </span>
          ) : null
        }
      >
        {reviewsCopy.title}
      </SectionHeading>

      <ul className="mt-5 grid gap-4 lg:grid-cols-2">
        {profile.reviews.map((review, index) => (
          <li
            key={index}
            className="relative flex flex-col gap-3 overflow-hidden rounded-3xl border border-border bg-card p-5 before:absolute before:inset-x-0 before:top-0 before:h-1 before:bg-linear-to-r before:from-accent-500 before:via-violet-400 before:to-coral-500"
          >
            <div className="flex items-center gap-3">
              <span className="relative flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary-soft text-[14px] font-bold text-primary-soft-foreground">
                {review.clientLogoUrl ? (
                  <Image
                    src={review.clientLogoUrl}
                    alt=""
                    fill
                    unoptimized={unoptimized}
                    sizes="40px"
                    className="object-cover"
                  />
                ) : (
                  review.clientName.slice(0, 1)
                )}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[14px] font-semibold text-foreground">
                  {review.clientSlug ? (
                    <Link
                      href={`/b/${review.clientSlug}` as Route}
                      className="rounded hover:text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                    >
                      {review.clientName}
                    </Link>
                  ) : (
                    review.clientName
                  )}
                </p>
                <p className="truncate text-[12px] text-muted-foreground">{review.jobTitle}</p>
              </div>
              <Stars value={review.rating} />
            </div>
            {review.text ? (
              <blockquote className="text-[14px] leading-6 text-text-secondary">
                “{review.text}”
              </blockquote>
            ) : null}
            <p className="mt-auto text-[12px] text-muted-foreground">
              {format(new Date(review.createdAt), "d MMM yyyy")}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Stars({ value }: { value: number }) {
  return (
    <span className="inline-flex gap-0.5" role="img" aria-label={reviewsCopy.starsLabel(value)}>
      {[1, 2, 3, 4, 5].map((step) => (
        <Star
          key={step}
          aria-hidden="true"
          className={cn(
            "size-3.5",
            step <= Math.round(value) ? "fill-warning text-warning" : "text-border-strong",
          )}
        />
      ))}
    </span>
  );
}

/** Count plus up to 8 avatars; creator avatars link to their own public page. */
export function ConnectionsSection({ profile }: SectionProps) {
  const total = profile.stats.connections;
  const preview = profile.connectionsPreview;
  const more = Math.max(0, total - preview.length);
  return (
    <div>
      <SectionHeading sectionKey="connections" aside={connectionsCopy.count(total)}>
        {connectionsCopy.title}
      </SectionHeading>
      <ul className="mt-5 flex flex-wrap items-center gap-3">
        {preview.map((connection, index) => {
          const avatar = (
            <span className="relative block size-14 overflow-hidden rounded-full bg-primary-soft ring-2 ring-background">
              {connection.avatarUrl ? (
                <Image
                  src={connection.avatarUrl}
                  alt=""
                  fill
                  unoptimized={unoptimized}
                  sizes="56px"
                  className="object-cover"
                />
              ) : (
                <span className="flex size-full items-center justify-center text-[16px] font-bold text-primary-soft-foreground">
                  {connection.name.slice(0, 1)}
                </span>
              )}
            </span>
          );
          return (
            <li key={index} title={connection.name}>
              {connection.username || connection.businessSlug ? (
                <Link
                  href={
                    connection.username
                      ? `/c/${connection.username}`
                      : `/b/${connection.businessSlug}`
                  }
                  aria-label={connectionsCopy.view(connection.name)}
                  className="block rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  {avatar}
                </Link>
              ) : (
                avatar
              )}
            </li>
          );
        })}
        {more > 0 ? (
          <li className="flex size-14 items-center justify-center rounded-full bg-muted text-[13px] font-semibold text-text-secondary">
            +{more}
          </li>
        ) : null}
      </ul>
    </div>
  );
}
