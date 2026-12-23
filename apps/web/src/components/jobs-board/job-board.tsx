"use client";

import {
  deliverableLabel,
  isNewJob,
  PUBLIC_JOB_SORTS,
  type PublicJobCard,
  type PublicJobSort,
} from "@aurevia/shared";
import { BriefcaseBusiness, Search, SlidersHorizontal, X } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Sheet, SheetClose, SheetContent } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { useLookups } from "@/lib/api/lookups";
import { usePublicJobs, type JobBoardPage } from "@/lib/api/public-jobs";
import {
  activeJobFilterCount,
  DEFAULT_JOB_SORT,
  toJobBoardParams,
  type JobBoardFilters,
} from "@/lib/job-board-params";

import { jobsBoardCopy as copy } from "./copy";
import { JobFilterPanel } from "./filter-panel";
import { PublicJobCardView } from "./public-job-card";

import type { Route } from "next";
import type { ReactNode } from "react";

const EMPTY: JobBoardFilters = { remote: false, sort: DEFAULT_JOB_SORT };

/**
 * The jobs board below the page header: search, sort, filters (sidebar on desktop, a sheet on
 * phones), the result count, removable filter chips and the job list. The URL holds the
 * filters, so every change navigates and the server renders the new first page; later pages
 * load as the visitor scrolls (with a "Load more" button as the fallback).
 *
 * The creator dashboard ("Find jobs") reuses it without `initialPage` (fetched in the browser),
 * with in-dashboard card links, a Save button per card and "New" badges.
 */
export function JobBoard({
  filters,
  initialPage,
  cardHref,
  cardAction,
  showNew = false,
}: {
  filters: JobBoardFilters;
  initialPage?: JobBoardPage;
  cardHref?: (job: PublicJobCard) => string;
  cardAction?: (job: PublicJobCard) => ReactNode;
  showNew?: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [text, setText] = useState(filters.q ?? "");
  // Back/forward or a cleared chip changes the URL query: show it in the box.
  const [shownQ, setShownQ] = useState(filters.q);
  if (shownQ !== filters.q) {
    setShownQ(filters.q);
    setText(filters.q ?? "");
  }

  const { data: lookups } = useLookups();
  const jobs = usePublicJobs(filters, initialPage);
  const items = jobs.data?.pages.flatMap((page) => page.data) ?? [];
  const total = jobs.data?.pages[0]?.meta.total ?? 0;
  const firstLoad = jobs.isPending;
  const filterCount = activeJobFilterCount(filters);

  const apply = (next: JobBoardFilters) => {
    const query = toJobBoardParams(next).toString();
    startTransition(() => {
      router.push(`${pathname}${query ? `?${query}` : ""}` as Route, { scroll: false });
    });
  };
  const patch = (change: Partial<JobBoardFilters>) => apply({ ...filters, ...change });
  const clearAll = () => apply({ ...EMPTY, q: filters.q, sort: filters.sort });

  // Infinite scroll: fetch the next page when the sentinel under the list comes into view.
  const sentinel = useRef<HTMLDivElement>(null);
  const { hasNextPage, isFetchingNextPage, fetchNextPage, isFetchNextPageError } = jobs;
  useEffect(() => {
    const node = sentinel.current;
    if (!node || !hasNextPage || isFetchNextPageError) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting && !isFetchingNextPage) void fetchNextPage();
      },
      { rootMargin: "600px 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, isFetchNextPageError, fetchNextPage]);

  const chips = filterChips(filters, lookups);

  return (
    <div className="flex flex-col gap-6">
      <div className="rounded-[1.75rem] bg-linear-to-r from-accent-500 via-violet-500 to-coral-500 p-px shadow-[0_24px_50px_-24px_rgb(15_23_42/0.45)]">
        <div className="flex flex-col gap-3 rounded-[calc(1.75rem-1px)] bg-card p-3 sm:flex-row sm:items-center">
          <form
            role="search"
            className="relative flex-1"
            onSubmit={(event) => {
              event.preventDefault();
              patch({ q: text.trim() || undefined });
            }}
          >
            <label htmlFor="jobs-search" className="sr-only">
              {copy.searchLabel}
            </label>
            <Search
              className="pointer-events-none absolute top-1/2 left-4 size-4.5 -translate-y-1/2 text-accent-500"
              aria-hidden="true"
            />
            <input
              id="jobs-search"
              type="search"
              value={text}
              maxLength={100}
              onChange={(event) => setText(event.target.value)}
              placeholder={copy.searchPlaceholder}
              enterKeyHint="search"
              className="h-12 w-full rounded-2xl border border-transparent bg-muted/60 pr-28 pl-11 text-[15px] text-foreground outline-none placeholder:text-muted-foreground focus-visible:border-accent-300 focus-visible:bg-card focus-visible:ring-4 focus-visible:ring-accent-500/15 dark:bg-white/[0.04] [&::-webkit-search-cancel-button]:hidden"
            />
            {text ? (
              <button
                type="button"
                aria-label={copy.clearSearch}
                onClick={() => {
                  setText("");
                  if (filters.q) patch({ q: undefined });
                }}
                className="absolute top-1/2 right-[5.5rem] flex size-7 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            ) : null}
            <Button
              type="submit"
              size="sm"
              className="absolute top-1/2 right-1.5 h-9 -translate-y-1/2 rounded-xl border-0 bg-linear-to-r from-accent-500 via-violet-500 to-coral-500 px-4 text-white shadow-md hover:brightness-110"
            >
              {copy.search}
            </Button>
          </form>
          <div className="flex gap-2">
            <Button
              variant="secondary"
              className="h-12 flex-1 rounded-2xl lg:hidden"
              onClick={() => setSheetOpen(true)}
            >
              <SlidersHorizontal aria-hidden="true" />
              {filterCount ? copy.filtersCount(filterCount) : copy.filters}
            </Button>
            <Select
              value={filters.sort}
              onValueChange={(value) => patch({ sort: value as PublicJobSort })}
            >
              <SelectTrigger
                aria-label={copy.sortLabel}
                className="h-12 flex-1 rounded-2xl border-transparent bg-muted/60 font-medium sm:w-48 sm:flex-none dark:bg-white/[0.04]"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PUBLIC_JOB_SORTS.map((sort) => (
                  <SelectItem key={sort} value={sort}>
                    {copy.sorts[sort]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[272px_minmax(0,1fr)]">
        <aside className="hidden lg:block" aria-label={copy.filters}>
          <div className="sticky top-20 flex max-h-[calc(100dvh-7rem)] flex-col overflow-y-auto rounded-3xl border border-border bg-card p-5 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-[15px] font-semibold text-foreground">
                <span className="flex size-7 items-center justify-center rounded-lg bg-linear-to-br from-accent-500 to-coral-500 text-white">
                  <SlidersHorizontal className="size-3.5" aria-hidden="true" />
                </span>
                {filterCount ? copy.filtersCount(filterCount) : copy.filters}
              </h2>
              {filterCount ? (
                <Button variant="link" size="sm" onClick={clearAll}>
                  {copy.clearAll}
                </Button>
              ) : null}
            </div>
            <JobFilterPanel filters={filters} lookups={lookups} onChange={patch} />
          </div>
        </aside>

        <section
          aria-label={copy.count(total)}
          aria-busy={pending}
          className="flex min-w-0 flex-col gap-4"
        >
          <div className="flex min-h-6 flex-wrap items-center gap-x-3 gap-y-2">
            <p
              className="inline-flex h-8 items-center gap-2 rounded-pill border border-border bg-card px-3 text-[13px] font-semibold text-foreground shadow-sm"
              aria-live="polite"
            >
              <BriefcaseBusiness className="size-3.5 text-accent-500" aria-hidden="true" />
              {firstLoad ? copy.loadingFirst : copy.count(total)}
            </p>
            {chips.map((chip) => (
              <button
                key={chip.key}
                type="button"
                onClick={() => patch(chip.clear)}
                aria-label={copy.removeFilter(chip.label)}
                className="inline-flex h-8 items-center gap-1 rounded-pill bg-linear-to-r from-accent-500 via-violet-500 to-coral-500 px-3 text-[12px] font-semibold text-white shadow-sm transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                {chip.label}
                <X className="size-3.5" aria-hidden="true" />
              </button>
            ))}
          </div>

          {firstLoad ? (
            <ul className="grid gap-4 md:grid-cols-2" aria-hidden="true">
              {Array.from({ length: 4 }, (_, i) => (
                <li key={i}>
                  <Skeleton className="h-64 w-full rounded-3xl" />
                </li>
              ))}
            </ul>
          ) : jobs.isError && items.length === 0 ? (
            <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border px-6 py-14 text-center">
              <p className="text-[14px] text-destructive">{copy.loadError}</p>
              <Button variant="secondary" size="sm" onClick={() => void jobs.refetch()}>
                {copy.retry}
              </Button>
            </div>
          ) : items.length === 0 ? (
            <div className="relative flex flex-col items-center gap-3 overflow-hidden rounded-3xl border border-dashed border-border bg-card px-6 py-14 text-center">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -top-20 left-1/2 size-64 -translate-x-1/2 rounded-full bg-accent-500/10 blur-3xl"
              />
              <span className="flex size-14 items-center justify-center rounded-2xl bg-linear-to-br from-accent-500 via-violet-500 to-coral-500 text-white shadow-lg">
                <BriefcaseBusiness className="size-6" aria-hidden="true" />
              </span>
              <h2 className="font-display text-[18px] font-bold text-foreground">
                {copy.empty.title}
              </h2>
              <p className="max-w-sm text-[14px] text-text-secondary">{copy.empty.body}</p>
              {filterCount || filters.q ? (
                <Button variant="secondary" onClick={() => apply({ ...EMPTY, sort: filters.sort })}>
                  {copy.empty.clear}
                </Button>
              ) : null}
            </div>
          ) : (
            <>
              <ul
                className={
                  pending
                    ? "grid gap-4 opacity-60 transition-opacity md:grid-cols-2 2xl:grid-cols-3"
                    : "grid gap-4 transition-opacity md:grid-cols-2 2xl:grid-cols-3"
                }
              >
                {items.map((job, index) => (
                  <li key={job.id}>
                    <PublicJobCardView
                      job={job}
                      index={index}
                      headingLevel="h2"
                      href={cardHref?.(job)}
                      action={cardAction?.(job)}
                      isNew={showNew && isNewJob(job.createdAt)}
                    />
                  </li>
                ))}
              </ul>
              <div ref={sentinel} className="flex flex-col items-center gap-2 py-4">
                {isFetchNextPageError ? (
                  <>
                    <p className="text-[13px] text-destructive">{copy.error}</p>
                    <Button variant="secondary" size="sm" onClick={() => void fetchNextPage()}>
                      {copy.retry}
                    </Button>
                  </>
                ) : hasNextPage ? (
                  <Button
                    variant="secondary"
                    loading={isFetchingNextPage}
                    onClick={() => void fetchNextPage()}
                    className="rounded-pill border border-border px-6 shadow-sm"
                  >
                    {isFetchingNextPage ? copy.loading : copy.loadMore}
                  </Button>
                ) : (
                  <p className="text-[13px] text-muted-foreground">{copy.end}</p>
                )}
              </div>
            </>
          )}
        </section>
      </div>

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent title={copy.filters} className="w-full max-w-sm">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <h2 className="text-[16px] font-semibold text-foreground">
              {filterCount ? copy.filtersCount(filterCount) : copy.filters}
            </h2>
            <div className="flex items-center gap-1">
              {filterCount ? (
                <Button variant="link" size="sm" onClick={clearAll}>
                  {copy.clearAll}
                </Button>
              ) : null}
              <SheetClose asChild>
                <Button variant="ghost" size="icon-sm" aria-label={copy.closeFilters}>
                  <X aria-hidden="true" />
                </Button>
              </SheetClose>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto p-4">
            <JobFilterPanel filters={filters} lookups={lookups} onChange={patch} />
          </div>
          <div className="border-t border-border p-4">
            <SheetClose asChild>
              <Button className="w-full" loading={pending}>
                {copy.showResults} · {copy.count(total)}
              </Button>
            </SheetClose>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}

type Lookups = ReturnType<typeof useLookups>["data"];

/** Removable chips for the active filters, labelled with names from the lookups. */
function filterChips(filters: JobBoardFilters, lookups: Lookups) {
  const name = (list: { id: string; name: string }[] | undefined, id: string) =>
    list?.find((item) => item.id === id)?.name;
  const chips: { key: string; label: string; clear: Partial<JobBoardFilters> }[] = [];
  if (filters.remote) {
    chips.push({ key: "remote", label: copy.filter.remoteOnly, clear: { remote: false } });
  } else if (filters.cityId) {
    const label = name(lookups?.cities, filters.cityId);
    if (label) chips.push({ key: "city", label, clear: { cityId: undefined } });
  }
  if (filters.categoryId) {
    const label = name(lookups?.categories, filters.categoryId);
    if (label) chips.push({ key: "category", label, clear: { categoryId: undefined } });
  }
  if (filters.creatorTypeId) {
    const label = name(lookups?.creatorTypes, filters.creatorTypeId);
    if (label) chips.push({ key: "type", label, clear: { creatorTypeId: undefined } });
  }
  if (filters.deliverable) {
    chips.push({
      key: "deliverable",
      label: deliverableLabel(filters.deliverable),
      clear: { deliverable: undefined },
    });
  }
  if (filters.budgetMin !== undefined || filters.budgetMax !== undefined) {
    chips.push({
      key: "budget",
      label: copy.filter.budgetChip(filters.budgetMin, filters.budgetMax),
      clear: { budgetMin: undefined, budgetMax: undefined },
    });
  }
  if (filters.postedWithin) {
    chips.push({
      key: "posted",
      label: copy.filter.postedWithin[filters.postedWithin],
      clear: { postedWithin: undefined },
    });
  }
  return chips;
}
