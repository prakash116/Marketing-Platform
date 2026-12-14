"use client";

import { CREATOR_SEARCH_SORTS, type CreatorSearchSort } from "@aurevia/shared";
import { Loader2, Search, SearchX, SlidersHorizontal, X } from "lucide-react";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";

import { ActiveFilters } from "@/components/creator-search/active-filters";
import { creatorSearchCopy as copy } from "@/components/creator-search/copy";
import { CreatorActions } from "@/components/creator-search/creator-actions";
import { CreatorFilterPanel } from "@/components/creator-search/filter-panel";
import { CreatorCard } from "@/components/creators/creator-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Sheet, SheetClose, SheetContent } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { useCreatorSearch } from "@/lib/api/creator-search";
import { useLookups } from "@/lib/api/lookups";
import {
  activeFilterCount,
  clearFilters,
  parseCreatorSearchParams,
  toCreatorSearchParams,
  toCreatorSearchQuery,
  type CreatorSearchFilters,
} from "@/lib/creator-search-params";

function CardSkeleton() {
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4">
      <div className="flex items-start gap-3">
        <Skeleton className="size-14 rounded-full" />
        <div className="flex flex-1 flex-col gap-2 pt-1">
          <Skeleton className="h-4 w-2/3" />
          <Skeleton className="h-3 w-1/2" />
          <Skeleton className="h-3 w-1/3" />
        </div>
      </div>
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-8 w-full" />
    </div>
  );
}

/**
 * Find creators: search, filters (sidebar on desktop, sheet on phones), sort, result count and
 * infinite-scrolling cards with shortlist / invite / message / connect actions. Every filter
 * lives in the URL, so a search can be shared or bookmarked.
 */
export default function FindCreatorsPage() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const filters = useMemo(
    () => parseCreatorSearchParams(new URLSearchParams(searchParams.toString())),
    [searchParams],
  );
  const query = useMemo(() => toCreatorSearchQuery(filters), [filters]);
  const { data: lookups } = useLookups();
  const search = useCreatorSearch(query);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [text, setText] = useState(filters.q ?? "");

  // Native replaceState: the URL (and useSearchParams) update synchronously with no server
  // round trip, so a filter change refetches only the search API and the debounced text
  // below always reads the latest filters from window.location.
  const apply = (next: CreatorSearchFilters) => {
    const params = toCreatorSearchParams(next).toString();
    window.history.replaceState(null, "", params ? `${pathname}?${params}` : pathname);
  };

  // Debounced search text -> URL. Reads the live URL so a filter changed meanwhile is kept.
  useEffect(() => {
    const timer = setTimeout(() => {
      const current = parseCreatorSearchParams(new URLSearchParams(window.location.search));
      const q = text.trim() || undefined;
      if (q !== current.q) apply({ ...current, q });
    }, 400);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only the typed text drives this
  }, [text]);

  // Back/forward or a shared link changes q under us: follow it.
  const [syncedQ, setSyncedQ] = useState(filters.q);
  if (syncedQ !== filters.q) {
    setSyncedQ(filters.q);
    if ((filters.q ?? "") !== text.trim()) setText(filters.q ?? "");
  }

  // Infinite scroll: fetch the next page as the sentinel nears the viewport.
  const sentinel = useRef<HTMLDivElement>(null);
  const { hasNextPage, isFetchingNextPage, fetchNextPage } = search;
  useEffect(() => {
    const node = sentinel.current;
    if (!node || !hasNextPage) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting) && !isFetchingNextPage) void fetchNextPage();
      },
      { rootMargin: "600px 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const creators = search.data?.pages.flatMap((page) => page.data) ?? [];
  const total = search.data?.pages[0]?.meta.total;
  const filterCount = activeFilterCount(filters);
  const clearAll = () => apply(clearFilters(filters));
  const firstLoad = search.isLoading;
  const refreshing = search.isFetching && !search.isFetchingNextPage && !firstLoad;

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-5">
      <header className="flex flex-col gap-1">
        <h1 className="font-display text-[24px] leading-8 font-bold text-foreground">
          {copy.title}
        </h1>
        <p className="text-[14px] text-muted-foreground">{copy.subtitle}</p>
      </header>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <form
          role="search"
          className="relative flex-1"
          onSubmit={(event) => {
            event.preventDefault();
            apply({ ...filters, q: text.trim() || undefined });
          }}
        >
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="search"
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder={copy.searchPlaceholder}
            aria-label={copy.searchLabel}
            className="pr-10 pl-10"
          />
          {text ? (
            <button
              type="button"
              aria-label={copy.clearSearch}
              onClick={() => {
                setText("");
                apply({ ...filters, q: undefined });
              }}
              className="absolute top-1/2 right-2 flex size-7 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          ) : null}
        </form>
        <div className="flex gap-2">
          <Button
            variant="secondary"
            className="flex-1 lg:hidden"
            onClick={() => setSheetOpen(true)}
          >
            <SlidersHorizontal aria-hidden="true" />
            {copy.filtersWithCount(filterCount)}
          </Button>
          <Select
            value={filters.sort}
            onValueChange={(value) => apply({ ...filters, sort: value as CreatorSearchSort })}
          >
            <SelectTrigger aria-label={copy.sortLabel} className="flex-1 sm:w-52 sm:flex-none">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {CREATOR_SEARCH_SORTS.map((sort) => (
                <SelectItem key={sort} value={sort}>
                  {copy.sorts[sort]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[272px_minmax(0,1fr)]">
        <aside className="hidden lg:block" aria-label={copy.filters}>
          <div className="sticky top-4 flex max-h-[calc(100dvh-6rem)] flex-col overflow-y-auto rounded-2xl border border-border bg-card p-4">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-[15px] font-semibold text-foreground">
                {copy.filtersWithCount(filterCount)}
              </h2>
              {filterCount ? (
                <Button variant="link" size="sm" onClick={clearAll}>
                  {copy.clearAll}
                </Button>
              ) : null}
            </div>
            <CreatorFilterPanel filters={filters} lookups={lookups} onChange={apply} />
          </div>
        </aside>

        <section className="flex min-w-0 flex-col gap-4" aria-busy={search.isFetching}>
          <div className="flex min-h-6 flex-wrap items-center gap-x-3 gap-y-2">
            <p
              className="flex items-center gap-2 text-[14px] font-semibold text-foreground"
              aria-live="polite"
            >
              {total === undefined
                ? copy.loading
                : filters.q
                  ? copy.resultCountFor(total, filters.q)
                  : copy.resultCount(total)}
              {refreshing ? (
                <Loader2 className="size-4 animate-spin text-muted-foreground" aria-hidden="true" />
              ) : null}
            </p>
          </div>
          <ActiveFilters
            filters={filters}
            lookups={lookups}
            onChange={apply}
            onClearAll={clearAll}
          />

          {search.isError && !creators.length ? (
            <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-card px-6 py-12 text-center">
              <p className="text-[14px] text-text-secondary">{copy.error}</p>
              <Button variant="secondary" onClick={() => void search.refetch()}>
                {copy.retry}
              </Button>
            </div>
          ) : firstLoad ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }, (_, i) => (
                <CardSkeleton key={i} />
              ))}
            </div>
          ) : creators.length === 0 ? (
            <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border bg-card px-6 py-14 text-center">
              <span className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <SearchX className="size-6" aria-hidden="true" />
              </span>
              <p className="text-[16px] font-semibold text-foreground">{copy.emptyTitle}</p>
              <p className="max-w-sm text-[14px] text-muted-foreground">
                {filterCount || filters.q ? copy.emptyBody : copy.emptyNoFilters}
              </p>
              {filterCount || filters.q ? (
                <Button
                  variant="secondary"
                  onClick={() => {
                    setText("");
                    apply({ ...clearFilters(filters), q: undefined });
                  }}
                >
                  {copy.clearAll}
                </Button>
              ) : null}
            </div>
          ) : (
            <>
              <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {creators.map((creator) => (
                  <li key={creator.id} className="min-w-0">
                    <CreatorCard
                      creator={creator}
                      className="h-full"
                      actions={<CreatorActions creator={creator} />}
                    />
                  </li>
                ))}
              </ul>
              <div ref={sentinel} className="flex justify-center py-2">
                {search.hasNextPage ? (
                  <Button
                    variant="secondary"
                    disabled={search.isFetchingNextPage}
                    onClick={() => void search.fetchNextPage()}
                  >
                    {search.isFetchingNextPage ? (
                      <Loader2 className="animate-spin" aria-hidden="true" />
                    ) : null}
                    {search.isFetchingNextPage ? copy.loadingMore : copy.loadMore}
                  </Button>
                ) : (
                  <p className="text-[13px] text-muted-foreground">{copy.endOfResults}</p>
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
              {copy.filtersWithCount(filterCount)}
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
            <CreatorFilterPanel filters={filters} lookups={lookups} onChange={apply} />
          </div>
          <div className="border-t border-border p-4">
            <SheetClose asChild>
              <Button className="w-full">{copy.showResults(total)}</Button>
            </SheetClose>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
