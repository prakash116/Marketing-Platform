"use client";

import { OFFER_TABS, type OfferTab } from "@aurevia/shared";
import { HandCoins } from "lucide-react";
import { usePathname, useSearchParams } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useOfferCounts, useOffers } from "@/lib/api/offers";
import { cn } from "@/lib/utils";

import { offersCopy as copy } from "./copy";
import { OfferCard } from "./offer-card";

import type { ReactNode } from "react";

/**
 * Pending · Accepted · Declined & expired tabs with counts (the tab lives in `?tab=`), then
 * the offers in that tab. Shared by the business Offers page and the creator Offers tab.
 */
export function OffersList({
  side,
  label,
  emptyAction,
}: {
  side: "business" | "creator";
  /** Accessible name of the tab list. */
  label: string;
  /** Shown under the empty state of the pending tab (e.g. "Find creators"). */
  emptyAction?: ReactNode;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const raw = searchParams.get("tab");
  const tab: OfferTab = (OFFER_TABS as readonly string[]).includes(raw ?? "")
    ? (raw as OfferTab)
    : "pending";
  const counts = useOfferCounts(side);
  const offers = useOffers(side, tab);

  // Native history keeps this a client-only URL change (no server round trip).
  const selectTab = (next: OfferTab) =>
    window.history.replaceState(
      null,
      "",
      next === "pending" ? pathname : `${pathname}?tab=${next}`,
    );

  return (
    <>
      <div
        role="tablist"
        aria-label={label}
        className="flex [scrollbar-width:none] gap-1 overflow-x-auto overflow-y-hidden border-b border-border"
      >
        {OFFER_TABS.map((t) => {
          const active = t === tab;
          const n = counts.data?.[t];
          return (
            <button
              key={t}
              type="button"
              role="tab"
              id={`offers-tab-${t}`}
              aria-selected={active}
              aria-controls="offers-panel"
              aria-label={copy.tabCount(copy.tabs[t], n)}
              onClick={() => selectTab(t)}
              className={cn(
                "-mb-px inline-flex h-11 shrink-0 items-center gap-2 border-b-2 px-3 text-[14px] font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring",
                active
                  ? "border-primary text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              <span className="sm:hidden">{copy.tabsShort[t]}</span>
              <span className="hidden sm:inline">{copy.tabs[t]}</span>
              {n !== undefined ? (
                <span
                  className={cn(
                    "min-w-6 rounded-full px-1.5 py-0.5 text-center text-[12px] tabular-nums",
                    active ? "bg-primary-soft text-primary-soft-foreground" : "bg-muted",
                  )}
                >
                  {n}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      <div id="offers-panel" role="tabpanel" aria-labelledby={`offers-tab-${tab}`}>
        {offers.isLoading ? (
          <ul className="flex flex-col gap-3">
            {Array.from({ length: 3 }, (_, i) => (
              <li key={i}>
                <Skeleton className="h-44 rounded-2xl" />
              </li>
            ))}
          </ul>
        ) : offers.isError ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-card px-6 py-12 text-center">
            <p className="text-[14px] text-text-secondary">{copy.error}</p>
            <Button variant="secondary" onClick={() => void offers.refetch()}>
              {copy.retry}
            </Button>
          </div>
        ) : offers.data?.length ? (
          <ul className="flex flex-col gap-3">
            {offers.data.map((offer) => (
              <OfferCard key={offer.id} offer={offer} side={side} />
            ))}
          </ul>
        ) : (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border bg-card px-6 py-14 text-center">
            <span className="flex size-12 items-center justify-center rounded-full bg-primary-soft text-primary">
              <HandCoins className="size-6" aria-hidden="true" />
            </span>
            <p className="max-w-md text-[14px] text-text-secondary">{copy.empty[side][tab]}</p>
            {tab === "pending" ? emptyAction : null}
          </div>
        )}
      </div>
    </>
  );
}
