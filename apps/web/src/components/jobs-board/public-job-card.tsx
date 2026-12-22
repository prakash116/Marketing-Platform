"use client";

import {
  deliverableLabel,
  formatINRCompact,
  type Deliverable,
  type PublicJobCard,
} from "@aurevia/shared";
import { formatDistanceToNowStrict } from "date-fns";
import {
  ArrowUpRight,
  BadgeCheck,
  CalendarClock,
  Clapperboard,
  Globe2,
  Image as ImageIcon,
  MapPin,
  PartyPopper,
  Sparkles,
  Store,
  UsersRound,
  Video,
  Play,
  type LucideIcon,
} from "lucide-react";
import { m, useInView, type Variants } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { useRef, useSyncExternalStore } from "react";

import { EASE_OUT_SOFT } from "@/components/motion/fade-in";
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

export const DELIVERABLE_ICONS: Partial<Record<Deliverable, LucideIcon>> = {
  INSTA_REEL: Clapperboard,
  INSTA_STORY: Sparkles,
  INSTA_POST: ImageIcon,
  YT_VIDEO: Play,
  YT_SHORT: Play,
  STORE_VISIT: Store,
  EVENT_APPEARANCE: PartyPopper,
  UGC_VIDEO: Video,
};
export const DELIVERABLE_TONES: Partial<Record<Deliverable, string>> = {
  INSTA_REEL: "bg-pink-50 text-pink-700 dark:bg-pink-500/15 dark:text-pink-200",
  INSTA_STORY: "bg-fuchsia-50 text-fuchsia-700 dark:bg-fuchsia-500/15 dark:text-fuchsia-200",
  INSTA_POST: "bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-200",
  YT_VIDEO: "bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-200",
  YT_SHORT: "bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-200",
  STORE_VISIT: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-200",
  EVENT_APPEARANCE: "bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-200",
  UGC_VIDEO: "bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-200",
};
const LOGO_WASHES = [
  "from-[#6366f1] to-[#a855f7]",
  "from-[#f97316] to-[#ec4899]",
  "from-[#0ea5e9] to-[#6366f1]",
  "from-[#10b981] to-[#06b6d4]",
  "from-[#f59e0b] to-[#f43f5e]",
];

const subscribeNoop = () => () => {};

function hash(text: string) {
  let value = 0;
  for (const char of text) value = (value * 31 + char.charCodeAt(0)) >>> 0;
  return value;
}

const card: Variants = {
  hidden: { opacity: 0, y: 24 },
  show: (index: number) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: EASE_OUT_SOFT, delay: (index % 2) * 0.08 },
  }),
  hover: { y: -4, transition: { type: "spring", stiffness: 320, damping: 24 } },
};
const frame: Variants = { hidden: { opacity: 0 }, show: { opacity: 0 }, hover: { opacity: 1 } };
const arrow: Variants = {
  hidden: { opacity: 0, x: -4, y: 4 },
  show: { opacity: 0, x: -4, y: 4 },
  hover: { opacity: 1, x: 0, y: 0 },
};
const logo: Variants = {
  hidden: { rotate: 0, scale: 1 },
  show: { rotate: 0, scale: 1 },
  hover: { rotate: -4, scale: 1.05, transition: { type: "spring", stiffness: 300, damping: 14 } },
};

/**
 * One open job, shared by the public board (/jobs), "Find jobs" and "Jobs for you". The title
 * is the card's link (stretched over the whole card); the business name links to /b/[slug]
 * and `action` (e.g. Save) sit above the stretched link so they stay separately clickable.
 *
 * Rendered in its visible state on the server (no hidden initial state), so the list shows
 * before JavaScript loads; once hydrated, cards below the fold rise into view as you scroll,
 * and hovering lifts the card and lights a gradient frame.
 */
export function PublicJobCardView({
  job,
  href,
  isNew = false,
  action,
  headingLevel = "h3",
  className,
  index = 0,
}: {
  job: PublicJobCard;
  /** Defaults to the public job page. */
  href?: string;
  isNew?: boolean;
  action?: ReactNode;
  headingLevel?: "h2" | "h3";
  className?: string;
  /** Position in its list, for the staggered reveal. */
  index?: number;
}) {
  const Heading = headingLevel;
  const ref = useRef<HTMLElement>(null);
  const hydrated = useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false,
  );
  const inView = useInView(ref, { once: true, amount: 0.15 });
  const urgent = daysLeft(job.applyBy) <= 2;
  const extraDeliverables = job.deliverables.length - 3;
  const wash = LOGO_WASHES[hash(job.business.name) % LOGO_WASHES.length];

  return (
    <m.article
      ref={ref}
      custom={index}
      variants={card}
      initial={false}
      animate={hydrated && !inView ? "hidden" : "show"}
      whileHover="hover"
      className={cn(
        "group relative h-full rounded-3xl shadow-sm transition-shadow duration-300 focus-within:shadow-[0_24px_50px_-28px_rgb(79_70_229/0.45)] hover:shadow-[0_24px_50px_-28px_rgb(79_70_229/0.45)]",
        className,
      )}
    >
      {/* Card fill + border drawn on one element each (padding-box / border-box backgrounds), so the
          ring is the same width on every side at any zoom. The idle span has the plain border; the
          gradient span fades in on hover. */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-3xl border-2 border-transparent [background:linear-gradient(var(--color-card),var(--color-card))_padding-box,linear-gradient(var(--color-border),var(--color-border))_border-box]"
      />
      <m.span
        aria-hidden="true"
        variants={frame}
        className="pointer-events-none absolute inset-0 rounded-3xl border-2 border-transparent [background:linear-gradient(var(--color-card),var(--color-card))_padding-box,linear-gradient(to_bottom_right,var(--color-accent-500),#8b5cf6,var(--color-coral-500))_border-box]"
      />
      <div className="relative flex h-full flex-col gap-4 p-5">
        <div className="flex items-start gap-3">
          <m.span
            variants={logo}
            className={cn(
              "relative flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-linear-to-br font-display text-[18px] font-extrabold text-white shadow-md",
              wash,
            )}
          >
            {job.business.logoUrl ? (
              <Image
                src={job.business.logoUrl}
                alt=""
                fill
                unoptimized={unoptimized}
                sizes="48px"
                className="object-cover"
              />
            ) : (
              job.business.name.slice(0, 1)
            )}
          </m.span>
          <div className="min-w-0 flex-1">
            <Heading className="text-[16px] leading-6 font-semibold text-foreground">
              <Link
                href={href ?? `/jobs/${job.slug}`}
                className="rounded outline-none group-hover:text-primary after:absolute after:inset-0 after:rounded-3xl focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-ring"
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
                  className="size-4 shrink-0 text-sky-500"
                  role="img"
                  aria-label={copy.verified}
                />
              ) : null}
            </p>
          </div>
          {isNew ? (
            <span className="shrink-0 rounded-pill bg-linear-to-r from-coral-500 to-pink-500 px-2 py-0.5 text-[11px] font-bold tracking-wide text-white uppercase shadow-sm">
              {copy.new}
            </span>
          ) : null}
          {action ? <div className="relative z-10 shrink-0">{action}</div> : null}
        </div>

        <div className="flex items-end justify-between gap-3 rounded-2xl bg-muted/60 px-4 py-3 dark:bg-white/[0.04]">
          <div>
            <p className="text-[10.5px] font-bold tracking-[0.12em] text-muted-foreground uppercase">
              {copy.budget}
            </p>
            <p className="mt-0.5 font-display text-[20px] leading-6 font-extrabold text-foreground tabular-nums">
              {copy.budgetRange(
                formatINRCompact(job.budgetMinPaise),
                formatINRCompact(job.budgetMaxPaise),
              )}
            </p>
          </div>
          <m.span
            aria-hidden="true"
            variants={arrow}
            className="hidden size-9 items-center justify-center rounded-full bg-linear-to-br from-accent-500 to-coral-500 text-white shadow-md sm:flex"
          >
            <ArrowUpRight className="size-4" />
          </m.span>
        </div>

        {job.deliverables.length ? (
          <ul className="flex flex-wrap gap-1.5">
            {job.deliverables.slice(0, 3).map((d) => {
              const Icon = DELIVERABLE_ICONS[d] ?? Sparkles;
              return (
                <li
                  key={d}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-pill px-2.5 py-1 text-[12px] font-semibold",
                    DELIVERABLE_TONES[d] ?? "bg-muted text-text-secondary",
                  )}
                >
                  <Icon className="size-3.5" aria-hidden="true" />
                  {deliverableLabel(d)}
                </li>
              );
            })}
            {extraDeliverables > 0 ? (
              <li className="rounded-pill bg-muted px-2.5 py-1 text-[12px] font-semibold text-text-secondary">
                +{extraDeliverables}
              </li>
            ) : null}
          </ul>
        ) : null}

        <p className="flex items-center gap-1.5 text-[12.5px] text-muted-foreground">
          <UsersRound className="size-3.5 shrink-0" aria-hidden="true" />
          <span>{job.creatorTypes.length ? job.creatorTypes.join(" · ") : copy.anyCreator}</span>
        </p>

        <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-border pt-3 text-[12px] text-text-secondary">
          <span className="inline-flex items-center gap-1 font-medium text-foreground">
            {job.city ? (
              <MapPin className="size-3.5 text-coral-500" aria-hidden="true" />
            ) : (
              <Globe2 className="size-3.5 text-sky-500" aria-hidden="true" />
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
              "ml-auto inline-flex h-7 items-center gap-1.5 rounded-pill px-2.5 font-semibold",
              urgent
                ? "bg-coral-500/10 text-coral-600 dark:text-[#ffb39c]"
                : "bg-accent-50 text-accent-700 dark:bg-accent-500/15 dark:text-accent-200",
            )}
          >
            {urgent ? (
              <span aria-hidden="true" className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-coral-500 opacity-60" />
                <span className="relative inline-flex size-2 rounded-full bg-coral-500" />
              </span>
            ) : (
              <CalendarClock className="size-3.5" aria-hidden="true" />
            )}
            {closesLabel(job.applyBy)}
          </span>
        </div>
      </div>
    </m.article>
  );
}
