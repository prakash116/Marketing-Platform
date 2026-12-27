import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

import { skeletonCopy } from "./copy";

import type { ComponentPropsWithoutRef, ReactNode } from "react";

/**
 * `Skeleton`'s `bg-muted` all but vanishes on a white card. Route placeholders
 * use this slightly firmer tone so the page's shape reads at a glance.
 */
export function Block({ className, ...props }: ComponentPropsWithoutRef<"div">) {
  return <Skeleton className={cn("bg-foreground/8 dark:bg-foreground/12", className)} {...props} />;
}

/**
 * Wraps a page placeholder. One polite status announcement for assistive tech,
 * and everything inside is hidden from it: the blocks carry no meaning.
 */
export function PageSkeleton({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className={cn("animate-fade-up", className)}
    >
      <span className="sr-only">{skeletonCopy.loading}</span>
      <div aria-hidden="true">{children}</div>
    </div>
  );
}

/** A set of width hints so text lines never look like a stack of identical bars. */
const LINE_WIDTHS = ["w-full", "w-11/12", "w-4/5", "w-9/12", "w-3/5"] as const;

/** `count` lines of body text; the last one short, like a paragraph ends. */
export function Lines({
  count = 3,
  className,
  lineClassName,
}: {
  count?: number;
  className?: string;
  lineClassName?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-2.5", className)}>
      {Array.from({ length: count }, (_, i) => (
        <Block
          key={i}
          className={cn(
            "h-3.5 rounded-full",
            i === count - 1 ? "w-1/2" : LINE_WIDTHS[i % LINE_WIDTHS.length],
            lineClassName,
          )}
        />
      ))}
    </div>
  );
}

/** Eyebrow + heading + two lines of intro, the shape every section opens with. */
export function HeadingBlock({
  centered = false,
  className,
}: {
  centered?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-4", centered && "items-center text-center", className)}>
      <Block className="h-6 w-28 rounded-pill" />
      <Block className={cn("h-9 w-full max-w-xl rounded-lg sm:h-11", centered && "mx-auto")} />
      <Block className={cn("h-9 w-3/4 max-w-md rounded-lg sm:h-11", centered && "mx-auto")} />
      <Lines count={2} className={cn("mt-1 w-full max-w-lg", centered && "items-center")} />
    </div>
  );
}

/** A card: optional media band, then title, then lines. */
export function CardSkeleton({
  media = false,
  lines = 2,
  className,
}: {
  media?: boolean;
  lines?: number;
  className?: string;
}) {
  return (
    <div className={cn("overflow-hidden rounded-2xl border border-border bg-card", className)}>
      {media ? <Block className="aspect-[4/3] w-full rounded-none" /> : null}
      <div className="flex flex-col gap-3 p-5">
        <Block className="h-5 w-2/3 rounded-md" />
        <Lines count={lines} />
      </div>
    </div>
  );
}

/** A row of stat tiles, as on the dashboards. */
export function StatRowSkeleton({ count = 4, className }: { count?: number; className?: string }) {
  return (
    <div
      className={cn(
        "grid grid-cols-2 gap-3",
        count > 4 ? "lg:grid-cols-5" : "lg:grid-cols-4",
        className,
      )}
    >
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4">
          <div className="flex items-center justify-between">
            <Block className="h-3 w-20 rounded-full" />
            <Block className="size-8 rounded-xl" />
          </div>
          <Block className="h-7 w-16 rounded-md" />
          <Block className="h-3 w-24 rounded-full" />
        </div>
      ))}
    </div>
  );
}

/** A list of rows, each an avatar/thumb, two lines and a trailing chip. */
export function ListSkeleton({
  rows = 5,
  thumb = "circle",
  className,
}: {
  rows?: number;
  thumb?: "circle" | "square" | "none";
  className?: string;
}) {
  return (
    <div
      className={cn(
        "divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card",
        className,
      )}
    >
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-4 p-4">
          {thumb === "none" ? null : (
            <Block
              className={cn("size-11 shrink-0", thumb === "circle" ? "rounded-full" : "rounded-xl")}
            />
          )}
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <Block className="h-4 w-1/2 max-w-56 rounded-md" />
            <Block className="h-3 w-3/4 max-w-80 rounded-full" />
          </div>
          <Block className="hidden h-7 w-20 rounded-pill sm:block" />
        </div>
      ))}
    </div>
  );
}

/** A table: header row then `rows` body rows. */
export function TableSkeleton({
  rows = 6,
  cols = 5,
  className,
}: {
  rows?: number;
  cols?: number;
  className?: string;
}) {
  return (
    <div className={cn("overflow-hidden rounded-2xl border border-border bg-card", className)}>
      <div
        className="grid gap-4 border-b border-border bg-muted/40 px-5 py-3"
        style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
      >
        {Array.from({ length: cols }, (_, i) => (
          <Block key={i} className="h-3 w-3/5 rounded-full" />
        ))}
      </div>
      {Array.from({ length: rows }, (_, r) => (
        <div
          key={r}
          className="grid gap-4 border-b border-border px-5 py-4 last:border-b-0"
          style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
        >
          {Array.from({ length: cols }, (_, c) => (
            <Block key={c} className={cn("h-3.5 rounded-full", c === 0 ? "w-4/5" : "w-3/5")} />
          ))}
        </div>
      ))}
    </div>
  );
}

/** Title row for an app page: heading + sub-line on the left, one action on the right. */
export function PageTitleSkeleton({
  action = true,
  className,
}: {
  action?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("flex items-start justify-between gap-4", className)}>
      <div className="flex flex-col gap-2.5">
        <Block className="h-7 w-44 rounded-md sm:h-8 sm:w-56" />
        <Block className="h-3.5 w-64 max-w-[70vw] rounded-full" />
      </div>
      {action ? <Block className="h-10 w-28 rounded-pill" /> : null}
    </div>
  );
}

/** A filter bar: a wide search box and two selects. */
export function FilterBarSkeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "grid gap-3 rounded-2xl border border-border bg-card p-3 sm:p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,240px)_auto_auto]",
        className,
      )}
    >
      <Block className="h-11 rounded-xl" />
      <Block className="h-11 rounded-xl" />
      <Block className="h-11 w-full rounded-xl lg:w-28" />
      <Block className="h-11 w-full rounded-pill lg:w-28" />
    </div>
  );
}

/** Public-page hero: text on the left, a tall visual on the right. */
export function MarketingHeroSkeleton({ className }: { className?: string }) {
  return (
    <section
      className={cn(
        "mx-auto w-full max-w-400 px-4 pt-10 pb-12 sm:pt-14 lg:w-[92%] lg:px-0 lg:pt-20 lg:pb-16",
        className,
      )}
    >
      <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,34rem)] lg:gap-16">
        <div className="flex flex-col gap-5">
          <Block className="h-7 w-32 rounded-pill" />
          <Block className="h-12 w-full max-w-2xl rounded-xl sm:h-14 lg:h-16" />
          <Block className="h-12 w-5/6 max-w-xl rounded-xl sm:h-14 lg:h-16" />
          <Lines count={2} className="mt-2 max-w-xl" lineClassName="h-4" />
          <div className="mt-3 flex flex-wrap gap-3">
            <Block className="h-12 w-40 rounded-pill" />
            <Block className="h-12 w-36 rounded-pill" />
          </div>
          <div className="mt-2 flex flex-wrap gap-5">
            <Block className="h-3.5 w-28 rounded-full" />
            <Block className="h-3.5 w-32 rounded-full" />
            <Block className="h-3.5 w-24 rounded-full" />
          </div>
        </div>
        <Block className="aspect-[4/3] w-full rounded-3xl" />
      </div>
    </section>
  );
}

/** A marketing section: centred heading then a 3-up card grid. */
export function CardGridSectionSkeleton({
  cards = 3,
  media = false,
  className,
}: {
  cards?: number;
  media?: boolean;
  className?: string;
}) {
  return (
    <section
      className={cn("mx-auto w-full max-w-400 px-4 py-12 sm:py-16 lg:w-[92%] lg:px-0", className)}
    >
      <HeadingBlock centered className="mx-auto max-w-2xl" />
      <div
        className={cn(
          "mt-10 grid gap-5 sm:grid-cols-2",
          cards === 4 ? "lg:grid-cols-4" : "lg:grid-cols-3",
        )}
      >
        {Array.from({ length: cards }, (_, i) => (
          <CardSkeleton key={i} media={media} lines={3} />
        ))}
      </div>
    </section>
  );
}

/** A public profile head: big avatar, name, handle, chips, two buttons. */
export function ProfileHeadSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("flex flex-col gap-6 sm:flex-row sm:items-end", className)}>
      <Block className="size-28 shrink-0 rounded-3xl sm:size-36" />
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <Block className="h-9 w-64 max-w-full rounded-lg" />
        <Block className="h-4 w-40 rounded-full" />
        <div className="flex flex-wrap gap-2 pt-1">
          <Block className="h-7 w-24 rounded-pill" />
          <Block className="h-7 w-28 rounded-pill" />
          <Block className="h-7 w-20 rounded-pill" />
        </div>
      </div>
      <div className="flex gap-3">
        <Block className="h-11 w-32 rounded-pill" />
        <Block className="h-11 w-11 rounded-pill" />
      </div>
    </div>
  );
}

/**
 * Industry hero: text on the left, a square on the right where the three.js
 * object will draw once the page arrives.
 */
export function IndustryHeroSkeleton({ className }: { className?: string }) {
  return (
    <section
      className={cn(
        "mx-auto w-full max-w-400 px-4 pt-10 pb-12 sm:pt-14 lg:w-[92%] lg:px-0 lg:pt-20 lg:pb-16",
        className,
      )}
    >
      <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,30rem)] lg:gap-16">
        <div className="flex flex-col gap-5">
          <Block className="h-7 w-36 rounded-pill" />
          <Block className="h-12 w-full max-w-2xl rounded-xl sm:h-14 lg:h-16" />
          <Block className="h-12 w-4/5 max-w-xl rounded-xl sm:h-14 lg:h-16" />
          <Lines count={3} className="mt-2 max-w-xl" lineClassName="h-4" />
          <div className="mt-3 flex flex-wrap gap-3">
            <Block className="h-12 w-44 rounded-pill" />
            <Block className="h-12 w-40 rounded-pill" />
          </div>
          <div className="mt-2 flex flex-wrap gap-5">
            <Block className="h-3.5 w-28 rounded-full" />
            <Block className="h-3.5 w-32 rounded-full" />
            <Block className="h-3.5 w-24 rounded-full" />
          </div>
        </div>
        <Block className="mx-auto aspect-square w-full max-w-md rounded-full lg:max-w-none" />
      </div>
    </section>
  );
}

/** A week of moments: heading, then `rows` timeline rows beside a tall aside. */
export function TimelineSectionSkeleton({
  rows = 5,
  className,
}: {
  rows?: number;
  className?: string;
}) {
  return (
    <section
      className={cn("mx-auto w-full max-w-400 px-4 py-12 sm:py-16 lg:w-[92%] lg:px-0", className)}
    >
      <HeadingBlock className="max-w-2xl" />
      <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
        <div className="flex flex-col gap-4">
          {Array.from({ length: rows }, (_, i) => (
            <div key={i} className="flex items-start gap-4">
              <Block className="size-10 shrink-0 rounded-full" />
              <div className="flex min-w-0 flex-1 flex-col gap-2.5">
                <Block className="h-3.5 w-28 rounded-full" />
                <Block className="h-16 w-full rounded-2xl" />
              </div>
            </div>
          ))}
        </div>
        <Block className="aspect-[4/5] w-full rounded-3xl" />
      </div>
    </section>
  );
}
