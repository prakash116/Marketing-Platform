import { deliverableLabel, formatINRCompact, type PublicJobCard } from "@aurevia/shared";
import { formatDistanceToNowStrict } from "date-fns";
import { BadgeCheck, CalendarClock, Globe2, MapPin } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { env } from "@/config/env";
import { cn } from "@/lib/utils";

import { jobsBoardCopy } from "./copy";

import type { Route } from "next";
import type { ReactNode } from "react";

const copy = jobsBoardCopy.card;
const unoptimized = env.NEXT_PUBLIC_APP_ENV === "development";
const DAY_MS = 24 * 60 * 60 * 1000;

/** Whole days until `applyBy` (0 = closes within the next 24 hours). */
export function daysLeft(applyBy: string, now = Date.now()): number {
  return Math.max(0, Math.floor((new Date(applyBy).getTime() - now) / DAY_MS));
}

export function closesLabel(applyBy: string, now = Date.now()): string {
  const days = daysLeft(applyBy, now);
  if (days === 0) return copy.closesToday;
  if (days === 1) return copy.closesTomorrow;
  return copy.closesIn(days);
}

/**
 * One open job, shared by the public board (/jobs), "Find jobs" and "Jobs for you". The title
 * is the card's link (stretched over the whole card); the business name links to /b/[slug]
 * and `action` (e.g. Save) sit above the stretched link so they stay separately clickable.
 */
export function PublicJobCardView({
  job,
  href,
  isNew = false,
  action,
  headingLevel = "h3",
  className,
}: {
  job: PublicJobCard;
  /** Defaults to the public job page. */
  href?: string;
  isNew?: boolean;
  action?: ReactNode;
  headingLevel?: "h2" | "h3";
  className?: string;
}) {
  const Heading = headingLevel;
  const urgent = daysLeft(job.applyBy) <= 2;
  const extraDeliverables = job.deliverables.length - 3;

  return (
    <article
      className={cn(
        "group relative flex h-full flex-col gap-4 rounded-2xl border border-border bg-card p-5 transition-[border-color,box-shadow] focus-within:border-primary/60 hover:border-primary/60 hover:shadow-md",
        className,
      )}
    >
      <div className="flex items-start gap-3">
        <span className="relative flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-primary-soft text-[15px] font-bold text-primary-soft-foreground">
          {job.business.logoUrl ? (
            <Image
              src={job.business.logoUrl}
              alt=""
              fill
              unoptimized={unoptimized}
              sizes="44px"
              className="object-cover"
            />
          ) : (
            job.business.name.slice(0, 1)
          )}
        </span>
        <div className="min-w-0 flex-1">
          <Heading className="text-[16px] leading-6 font-semibold text-foreground">
            <Link
              href={href ?? `/jobs/${job.slug}`}
              className="rounded outline-none group-hover:text-primary after:absolute after:inset-0 after:rounded-2xl focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-ring"
            >
              {job.title}
            </Link>
          </Heading>
          <p className="mt-0.5 flex min-w-0 items-center gap-1 text-[13px] text-text-secondary">
            {job.business.slug ? (
              <Link
                href={`/b/${job.business.slug}` as Route}
                className="relative z-10 truncate rounded hover:text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                {job.business.name}
              </Link>
            ) : (
              <span className="truncate">{job.business.name}</span>
            )}
            {job.business.isVerified ? (
              <BadgeCheck
                className="size-4 shrink-0 text-primary"
                role="img"
                aria-label={copy.verified}
              />
            ) : null}
          </p>
        </div>
        {isNew ? (
          <span className="shrink-0 rounded-full bg-accent px-2 py-0.5 text-[11px] font-bold tracking-wide text-accent-foreground uppercase">
            {copy.new}
          </span>
        ) : null}
        {action ? <div className="relative z-10 shrink-0">{action}</div> : null}
      </div>

      <p className="font-display text-[18px] leading-6 font-bold text-foreground tabular-nums">
        {copy.budgetRange(
          formatINRCompact(job.budgetMinPaise),
          formatINRCompact(job.budgetMaxPaise),
        )}
      </p>

      {job.deliverables.length ? (
        <ul className="flex flex-wrap gap-1.5">
          {job.deliverables.slice(0, 3).map((d) => (
            <li
              key={d}
              className="rounded-full bg-muted px-2.5 py-1 text-[12px] font-medium text-text-secondary"
            >
              {deliverableLabel(d)}
            </li>
          ))}
          {extraDeliverables > 0 ? (
            <li className="rounded-full bg-muted px-2.5 py-1 text-[12px] font-medium text-text-secondary">
              +{extraDeliverables}
            </li>
          ) : null}
        </ul>
      ) : null}

      <p className="text-[12px] text-muted-foreground">
        {job.creatorTypes.length ? job.creatorTypes.join(" · ") : copy.anyCreator}
      </p>

      <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-border pt-3 text-[12px] text-text-secondary">
        <span className="inline-flex items-center gap-1">
          {job.city ? (
            <MapPin className="size-3.5" aria-hidden="true" />
          ) : (
            <Globe2 className="size-3.5" aria-hidden="true" />
          )}
          {job.city ? job.city.name : copy.remote}
        </span>
        {/* Relative times differ by a few seconds between server and client render. */}
        <span suppressHydrationWarning>
          {copy.posted(formatDistanceToNowStrict(new Date(job.createdAt), { addSuffix: true }))}
        </span>
        <span
          suppressHydrationWarning
          className={cn(
            "ml-auto inline-flex items-center gap-1 font-semibold",
            urgent ? "text-warning-soft-foreground" : "text-text-secondary",
          )}
        >
          <CalendarClock className="size-3.5" aria-hidden="true" />
          {closesLabel(job.applyBy)}
        </span>
      </div>
    </article>
  );
}
