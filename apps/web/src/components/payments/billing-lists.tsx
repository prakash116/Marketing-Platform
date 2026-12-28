"use client";

import {
  formatINR,
  formatISTDate,
  type BusinessInvoiceView,
  type BusinessPaymentView,
  type PaymentStatus,
} from "@aurevia/shared";
import { AlertTriangle, FileText, ReceiptText, RotateCcw, Undo2 } from "lucide-react";
import Link from "next/link";

import { StatusBadge } from "@/components/jobs/status-badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useBusinessInvoices, useBusinessPayments } from "@/lib/api/payments";
import { cn } from "@/lib/utils";

import { billingCopy as copy, paymentStatusLabel } from "./copy";
import { InvoiceButton } from "./payment-status";

import type { Route } from "next";
import type { ReactNode } from "react";

export const PAYMENT_FILTERS = ["all", "SUBMITTED", "VERIFIED", "REJECTED", "REFUNDED"] as const;
export type PaymentFilter = (typeof PAYMENT_FILTERS)[number];

function ListState({
  loading,
  error,
  onRetry,
  empty,
  icon,
  children,
}: {
  loading: boolean;
  error: boolean;
  onRetry: () => void;
  empty: string | null;
  icon: ReactNode;
  children: ReactNode;
}) {
  if (loading) {
    return (
      <ul className="flex flex-col gap-3">
        {Array.from({ length: 3 }, (_, i) => (
          <li key={i}>
            <Skeleton className="h-20 rounded-2xl" />
          </li>
        ))}
      </ul>
    );
  }
  if (error) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-card px-6 py-12 text-center">
        <p className="text-[14px] text-text-secondary">{copy.error}</p>
        <Button variant="secondary" onClick={onRetry}>
          {copy.retry}
        </Button>
      </div>
    );
  }
  if (empty) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border bg-card px-6 py-14 text-center">
        <span className="flex size-12 items-center justify-center rounded-full bg-primary-soft text-primary">
          {icon}
        </span>
        <p className="max-w-md text-[14px] text-text-secondary">{empty}</p>
      </div>
    );
  }
  return <>{children}</>;
}

function LoadMore({
  hasMore,
  loading,
  onClick,
}: {
  hasMore: boolean;
  loading: boolean;
  onClick: () => void;
}) {
  if (!hasMore) return null;
  return (
    <div className="mt-4 flex justify-center">
      <Button variant="secondary" loading={loading} onClick={onClick}>
        {copy.loadMore}
      </Button>
    </div>
  );
}

function PaymentRow({ payment }: { payment: BusinessPaymentView }) {
  return (
    <li className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-5">
        <div className="min-w-0 flex-1">
          <Link
            href={`/business/contracts/${payment.contractId}` as Route}
            aria-label={copy.openContract(payment.title)}
            className="block truncate rounded text-[15px] font-semibold text-foreground outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-ring"
          >
            {payment.title}
          </Link>
          <p className="text-[13px] text-muted-foreground sm:truncate">
            {payment.creatorName}
            <span aria-hidden="true"> · </span>
            <span className="font-mono">{copy.utr(payment.utr)}</span>
            <span aria-hidden="true"> · </span>
            {copy.paidOn(formatISTDate(payment.createdAt))}
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 sm:flex-nowrap sm:justify-end">
          <p className="font-display text-[16px] font-bold text-foreground tabular-nums sm:w-28 sm:text-right">
            {formatINR(payment.totalPaise)}
          </p>
          <div className="flex shrink-0 justify-end sm:w-24">
            <StatusBadge status={payment.status} label={paymentStatusLabel[payment.status]} />
          </div>
          <div
            className={cn(
              "w-full shrink-0 sm:flex sm:w-28 sm:justify-end",
              payment.canResubmit || payment.invoiceId ? "flex" : "hidden",
            )}
          >
            {payment.canResubmit ? (
              <Button asChild size="sm">
                <Link href={`/business/contracts/${payment.contractId}/payment` as Route}>
                  <RotateCcw aria-hidden="true" />
                  {copy.resubmit}
                </Link>
              </Button>
            ) : payment.invoiceId ? (
              <InvoiceButton
                invoiceId={payment.invoiceId}
                label={copy.invoice}
                ariaLabel={copy.invoiceFor(payment.title)}
              />
            ) : null}
          </div>
        </div>
      </div>
      {payment.refund ? (
        <p className="flex gap-2 rounded-xl bg-muted p-3 text-[13px] text-text-secondary">
          <Undo2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>
            {copy.refunded(
              formatINR(payment.refund.amountPaise),
              formatISTDate(payment.refund.refundedAt),
            )}{" "}
            <span className="font-mono">{copy.refundRef(payment.refund.utr)}</span>
          </span>
        </p>
      ) : null}
      {payment.status === "REJECTED" && payment.rejectionReason ? (
        <p className="flex gap-2 rounded-xl bg-destructive-soft p-3 text-[13px] text-destructive-soft-foreground">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {payment.rejectionReason}
        </p>
      ) : null}
    </li>
  );
}

export function PaymentsList({
  filter,
  onFilter,
}: {
  filter: PaymentFilter;
  onFilter: (f: PaymentFilter) => void;
}) {
  const status: PaymentStatus | undefined = filter === "all" ? undefined : filter;
  const query = useBusinessPayments(status);
  const items = query.data?.pages.flatMap((p) => p.data) ?? [];

  return (
    <div className="flex flex-col gap-4">
      <div role="group" aria-label={copy.statusFilter} className="flex flex-wrap gap-2">
        {PAYMENT_FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            aria-pressed={f === filter}
            onClick={() => onFilter(f)}
            className={cn(
              "h-9 rounded-full border px-3.5 text-[13px] font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring",
              f === filter
                ? "border-primary bg-primary-soft text-primary-soft-foreground"
                : "border-border bg-card text-text-secondary hover:text-foreground",
            )}
          >
            {f === "all" ? copy.statusAll : paymentStatusLabel[f]}
          </button>
        ))}
      </div>
      <ListState
        loading={query.isLoading}
        error={query.isError}
        onRetry={() => void query.refetch()}
        empty={items.length ? null : status ? copy.emptyPaymentsFiltered : copy.emptyPayments}
        icon={<ReceiptText className="size-6" aria-hidden="true" />}
      >
        <ul className="flex flex-col gap-3">
          {items.map((p) => (
            <PaymentRow key={p.id} payment={p} />
          ))}
        </ul>
        <LoadMore
          hasMore={query.hasNextPage}
          loading={query.isFetchingNextPage}
          onClick={() => void query.fetchNextPage()}
        />
      </ListState>
    </div>
  );
}

function InvoiceRow({ invoice }: { invoice: BusinessInvoiceView }) {
  return (
    <li className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:gap-5 sm:p-5">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-muted text-text-secondary">
          <FileText className="size-5" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="truncate font-mono text-[14px] font-semibold text-foreground">
            {invoice.number}
          </p>
          <p className="text-[13px] text-muted-foreground sm:truncate">
            <Link
              href={`/business/contracts/${invoice.contractId}` as Route}
              className="rounded outline-none hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring"
            >
              {invoice.title}
            </Link>
            <span aria-hidden="true"> · </span>
            {invoice.creatorName}
            <span aria-hidden="true"> · </span>
            {copy.invoiceDate(formatISTDate(invoice.createdAt))}
          </p>
        </div>
      </div>
      <div className="flex items-center justify-between gap-4 sm:justify-end">
        <p className="font-display text-[16px] font-bold text-foreground tabular-nums sm:w-28 sm:text-right">
          {formatINR(invoice.totalPaise)}
        </p>
        <InvoiceButton
          invoiceId={invoice.id}
          label={copy.download}
          ariaLabel={copy.downloadLabel(invoice.number)}
        />
      </div>
    </li>
  );
}

export function InvoicesList() {
  const query = useBusinessInvoices();
  const items = query.data?.pages.flatMap((p) => p.data) ?? [];
  return (
    <ListState
      loading={query.isLoading}
      error={query.isError}
      onRetry={() => void query.refetch()}
      empty={items.length ? null : copy.emptyInvoices}
      icon={<FileText className="size-6" aria-hidden="true" />}
    >
      <ul className="flex flex-col gap-3">
        {items.map((inv) => (
          <InvoiceRow key={inv.id} invoice={inv} />
        ))}
      </ul>
      <LoadMore
        hasMore={query.hasNextPage}
        loading={query.isFetchingNextPage}
        onClick={() => void query.fetchNextPage()}
      />
    </ListState>
  );
}
