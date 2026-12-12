"use client";

import { usePathname, useSearchParams } from "next/navigation";

import {
  InvoicesList,
  PAYMENT_FILTERS,
  type PaymentFilter,
  PaymentsList,
} from "@/components/payments/billing-lists";
import { billingCopy as copy } from "@/components/payments/copy";
import { SpendReportView } from "@/components/payments/spend-report";
import { cn } from "@/lib/utils";

const TABS = ["payments", "invoices", "spend"] as const;
type Tab = (typeof TABS)[number];

/**
 * /business/payments: UPI payments (status filter, pay again after a rejection, invoice per
 * verified payment), GST invoices with PDF download and the spend report. Tab and status
 * filter live in the URL.
 */
export default function BusinessPaymentsPage() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const rawTab = searchParams.get("tab");
  const tab: Tab = (TABS as readonly string[]).includes(rawTab ?? "")
    ? (rawTab as Tab)
    : "payments";
  const rawStatus = searchParams.get("status");
  const status: PaymentFilter = (PAYMENT_FILTERS as readonly string[]).includes(rawStatus ?? "")
    ? (rawStatus as PaymentFilter)
    : "all";

  // Native history: a client-only URL change, no server round trip.
  const setParams = (next: { tab?: Tab; status?: PaymentFilter }) => {
    const params = new URLSearchParams(searchParams);
    const t = next.tab ?? tab;
    if (t === "payments") params.delete("tab");
    else params.set("tab", t);
    const s = t === "payments" ? (next.status ?? status) : "all";
    if (s === "all") params.delete("status");
    else params.set("status", s);
    const qs = params.toString();
    window.history.replaceState(null, "", qs ? `${pathname}?${qs}` : pathname);
  };

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-5">
      <header className="flex flex-col gap-1">
        <h1 className="font-display text-[24px] leading-8 font-bold text-foreground">
          {copy.title}
        </h1>
        <p className="text-[14px] text-muted-foreground">{copy.subtitle}</p>
      </header>

      <div
        role="tablist"
        aria-label={copy.title}
        className="flex [scrollbar-width:none] gap-1 overflow-x-auto overflow-y-hidden border-b border-border"
      >
        {TABS.map((t) => {
          const active = t === tab;
          return (
            <button
              key={t}
              type="button"
              role="tab"
              id={`billing-tab-${t}`}
              aria-selected={active}
              aria-controls="billing-panel"
              onClick={() => setParams({ tab: t })}
              className={cn(
                "-mb-px inline-flex h-11 shrink-0 items-center border-b-2 px-3 text-[14px] font-medium whitespace-nowrap outline-none focus-visible:ring-2 focus-visible:ring-ring",
                active
                  ? "border-primary text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              {copy.tabs[t]}
            </button>
          );
        })}
      </div>

      <div id="billing-panel" role="tabpanel" aria-labelledby={`billing-tab-${tab}`}>
        {tab === "payments" ? (
          <PaymentsList filter={status} onFilter={(s) => setParams({ status: s })} />
        ) : tab === "invoices" ? (
          <InvoicesList />
        ) : (
          <SpendReportView />
        )}
      </div>
    </div>
  );
}
