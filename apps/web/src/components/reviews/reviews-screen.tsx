"use client";

import {
  formatISTDate,
  REVIEW_DIRECTIONS,
  type MyReviewView,
  type ReviewDirection,
} from "@aurevia/shared";
import { PenLine, Star } from "lucide-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

import { StarsReadOnly } from "@/components/contracts/review-form";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { type ReviewSide, useMyReviews, useMyReviewsSummary } from "@/lib/api/reviews";
import { cn, initials } from "@/lib/utils";

import { reviewsCopy as copy } from "./copy";

import type { Route } from "next";

const contractHref = (side: ReviewSide, id: string) =>
  (side === "business" ? `/business/contracts/${id}` : `/creator/work/${id}`) as Route;

function SummaryCard({ side }: { side: ReviewSide }) {
  const { data, isLoading } = useMyReviewsSummary(side);
  if (isLoading || !data) return <Skeleton className="h-44 rounded-2xl" />;
  const { average, count, distribution } = data.received;
  const max = Math.max(1, ...distribution);

  return (
    <div className="flex flex-col gap-4">
      <section
        aria-label={copy.average}
        className="grid gap-5 rounded-2xl border border-border bg-card p-5 sm:grid-cols-[200px_minmax(0,1fr)] sm:p-6"
      >
        <div className="flex flex-col items-start gap-1 sm:border-r sm:border-border sm:pr-5">
          <p className="text-[12px] text-muted-foreground">{copy.average}</p>
          {average !== null ? (
            <>
              <p className="font-display text-[40px] leading-none font-bold text-foreground tabular-nums">
                {average.toFixed(1)}
                <span className="sr-only"> {copy.outOf}</span>
              </p>
              <StarsReadOnly rating={Math.round(average)} />
              <p className="text-[13px] text-text-secondary">{copy.fromCount(count)}</p>
            </>
          ) : (
            <p className="text-[15px] font-semibold text-foreground">{copy.noRating}</p>
          )}
          <p className="mt-2 text-[12px] text-muted-foreground">
            {copy.givenCount(data.givenCount)}
          </p>
        </div>
        <ul aria-label={copy.breakdownLabel} className="flex flex-col justify-center gap-2">
          {[5, 4, 3, 2, 1].map((stars) => {
            const n = distribution[stars - 1] ?? 0;
            return (
              <li
                key={stars}
                aria-label={copy.rowCount(stars, n)}
                className="grid grid-cols-[52px_minmax(0,1fr)_28px] items-center gap-3 text-[13px]"
              >
                <span
                  aria-hidden="true"
                  className="inline-flex items-center gap-1 text-text-secondary"
                >
                  {stars}
                  <Star className="size-3.5 fill-warning text-warning" />
                </span>
                <span aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-muted">
                  <span
                    className="block h-full rounded-full bg-warning"
                    style={{ width: `${(n / max) * 100}%` }}
                  />
                </span>
                <span aria-hidden="true" className="text-right text-muted-foreground tabular-nums">
                  {n}
                </span>
              </li>
            );
          })}
        </ul>
      </section>

      {data.pending.length ? (
        <section
          aria-labelledby="reviews-pending"
          className="rounded-2xl border border-primary-border bg-primary-soft/40 p-4 sm:p-5"
        >
          <h2 id="reviews-pending" className="text-[15px] font-semibold text-foreground">
            {copy.pendingTitle}
          </h2>
          <p className="mt-0.5 text-[13px] text-text-secondary">{copy.pendingHint}</p>
          <ul className="mt-3 flex flex-col gap-2">
            {data.pending.map((p) => (
              <li
                key={p.contractId}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-card px-3 py-2.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-[14px] font-medium text-foreground">
                    {p.counterpartName}
                  </p>
                  <p className="truncate text-[12px] text-muted-foreground">{p.title}</p>
                </div>
                <Button asChild size="sm">
                  <Link
                    href={contractHref(side, p.contractId)}
                    aria-label={copy.writeReviewFor(p.counterpartName, p.title)}
                  >
                    <PenLine aria-hidden="true" />
                    {copy.writeReview}
                  </Link>
                </Button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

function ReviewCard({ review, side }: { review: MyReviewView; side: ReviewSide }) {
  const { counterpart } = review;
  const href = counterpart.handle
    ? ((counterpart.kind === "creator"
        ? `/c/${counterpart.handle}`
        : `/b/${counterpart.handle}`) as Route)
    : null;
  return (
    <li className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <Avatar className="size-10">
          <AvatarImage src={counterpart.avatarUrl ?? undefined} alt="" />
          <AvatarFallback>{initials(counterpart.name)}</AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            {href ? (
              <Link
                href={href}
                aria-label={copy.viewProfile(counterpart.name)}
                className="truncate rounded text-[15px] font-semibold text-foreground outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-ring"
              >
                {counterpart.name}
              </Link>
            ) : (
              <span className="truncate text-[15px] font-semibold text-foreground">
                {counterpart.name}
              </span>
            )}
            <Badge variant={counterpart.kind === "creator" ? "primary" : "info"}>
              {copy.kindBadge[counterpart.kind]}
            </Badge>
          </div>
          <Link
            href={contractHref(side, review.contractId)}
            aria-label={copy.openContract(review.contractTitle)}
            className="block truncate rounded text-[13px] text-muted-foreground outline-none hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring"
          >
            {copy.aboutContract(review.contractTitle)}
          </Link>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          <StarsReadOnly rating={review.rating} />
          <p className="text-[12px] text-muted-foreground">{formatISTDate(review.createdAt)}</p>
        </div>
      </div>
      <p
        className={cn(
          "text-[14px] whitespace-pre-line",
          review.text ? "text-foreground" : "text-muted-foreground italic",
        )}
      >
        {review.text ?? copy.noText}
      </p>
    </li>
  );
}

/** Reviews received and given, with a rating summary and contracts still to review. */
export function ReviewsScreen({ side }: { side: ReviewSide }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const raw = searchParams.get("tab");
  const tab: ReviewDirection = (REVIEW_DIRECTIONS as readonly string[]).includes(raw ?? "")
    ? (raw as ReviewDirection)
    : "received";
  const list = useMyReviews(side, tab);
  const items = list.data?.pages.flatMap((p) => p.data) ?? [];

  const setTab = (t: ReviewDirection) => {
    const params = new URLSearchParams(searchParams);
    if (t === "received") params.delete("tab");
    else params.set("tab", t);
    const qs = params.toString();
    window.history.replaceState(null, "", qs ? `${pathname}?${qs}` : pathname);
  };

  const empty =
    tab === "given"
      ? copy.emptyGiven
      : side === "business"
        ? copy.emptyReceivedBusiness
        : copy.emptyReceivedCreator;

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-5">
      <header className="flex flex-col gap-1">
        <h1 className="font-display text-[24px] leading-8 font-bold text-foreground">
          {copy.title}
        </h1>
        <p className="text-[14px] text-muted-foreground">
          {side === "business" ? copy.subtitleBusiness : copy.subtitleCreator}
        </p>
      </header>

      <SummaryCard side={side} />

      <div role="tablist" aria-label={copy.title} className="flex gap-1 border-b border-border">
        {REVIEW_DIRECTIONS.map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            id={`reviews-tab-${t}`}
            aria-selected={t === tab}
            aria-controls="reviews-panel"
            onClick={() => setTab(t)}
            className={cn(
              "-mb-px inline-flex h-11 items-center border-b-2 px-3 text-[14px] font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring",
              t === tab
                ? "border-primary text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {copy.tabs[t]}
          </button>
        ))}
      </div>

      <div id="reviews-panel" role="tabpanel" aria-labelledby={`reviews-tab-${tab}`}>
        {list.isLoading ? (
          <div className="flex flex-col gap-3">
            {Array.from({ length: 3 }, (_, i) => (
              <Skeleton key={i} className="h-28 rounded-2xl" />
            ))}
          </div>
        ) : list.isError ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-card px-6 py-12 text-center">
            <p className="text-[14px] text-text-secondary">{copy.error}</p>
            <Button variant="secondary" onClick={() => void list.refetch()}>
              {copy.retry}
            </Button>
          </div>
        ) : items.length ? (
          <>
            <ul className="flex flex-col gap-3">
              {items.map((r) => (
                <ReviewCard key={r.id} review={r} side={side} />
              ))}
            </ul>
            {list.hasNextPage ? (
              <div className="mt-4 flex justify-center">
                <Button
                  variant="secondary"
                  loading={list.isFetchingNextPage}
                  onClick={() => void list.fetchNextPage()}
                >
                  {copy.loadMore}
                </Button>
              </div>
            ) : null}
          </>
        ) : (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border bg-card px-6 py-14 text-center">
            <span className="flex size-12 items-center justify-center rounded-full bg-primary-soft text-primary">
              <Star className="size-6" aria-hidden="true" />
            </span>
            <p className="max-w-md text-[14px] text-text-secondary">{empty}</p>
          </div>
        )}
      </div>
    </div>
  );
}
