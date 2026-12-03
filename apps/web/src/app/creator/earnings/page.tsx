"use client";

import { formatINR } from "@aurevia/shared";
import { formatDistanceToNowStrict } from "date-fns";
import Link from "next/link";

import { earningsCopy } from "@/components/earnings/copy";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useEarningsLedger, useEarningsSummary, usePayouts } from "@/lib/api/earnings";

import type { PayoutStatus } from "@aurevia/shared";
import type { Route } from "next";

const payoutBadgeVariant: Record<PayoutStatus, "success" | "warning"> = {
  PAID: "success",
  PENDING: "warning",
};

export default function EarningsPage() {
  const { data: summary, isLoading: summaryLoading } = useEarningsSummary();
  const { data: ledger, isLoading: ledgerLoading } = useEarningsLedger();
  const { data: payouts, isLoading: payoutsLoading } = usePayouts();

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-5">
      <h1 className="font-display text-[22px] leading-7 font-bold text-foreground">
        {earningsCopy.title}
      </h1>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <SummaryCard
          label={earningsCopy.lifetimeNet}
          value={summary ? formatINR(summary.lifetimeNetPaise) : null}
          loading={summaryLoading}
        />
        <SummaryCard
          label={earningsCopy.pending}
          value={summary ? formatINR(summary.pendingPaise) : null}
          loading={summaryLoading}
        />
        <SummaryCard
          label={earningsCopy.paidThisMonth}
          value={summary ? formatINR(summary.paidThisMonthPaise) : null}
          loading={summaryLoading}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{earningsCopy.ledgerTitle}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-2">
          {ledgerLoading ? (
            Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-14 w-full" />)
          ) : !ledger || ledger.length === 0 ? (
            <p className="text-[13px] text-muted-foreground">{earningsCopy.ledgerEmpty}</p>
          ) : (
            ledger.map((entry) => (
              <div
                key={entry.contractId}
                className="flex flex-col gap-1 rounded-lg border border-border p-3 text-[13px] sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="truncate font-semibold text-foreground">{entry.jobTitle}</p>
                  <p className="text-[12px] text-muted-foreground">
                    {earningsCopy.gross} {formatINR(entry.grossPaise)} · {earningsCopy.commission}{" "}
                    {formatINR(entry.commissionPaise)} · {earningsCopy.tds}{" "}
                    {formatINR(entry.tdsPaise)}
                  </p>
                </div>
                <div className="flex items-center gap-2 sm:flex-col sm:items-end">
                  <span className="font-semibold text-foreground">
                    {earningsCopy.net} {formatINR(entry.netPaise)}
                  </span>
                  {entry.payoutStatus ? (
                    <Badge variant={payoutBadgeVariant[entry.payoutStatus]}>
                      {entry.payoutStatus}
                    </Badge>
                  ) : null}
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{earningsCopy.payoutsTitle}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-2">
          {payoutsLoading ? (
            Array.from({ length: 2 }, (_, i) => <Skeleton key={i} className="h-14 w-full" />)
          ) : !payouts || payouts.length === 0 ? (
            <p className="text-[13px] text-muted-foreground">{earningsCopy.payoutsEmpty}</p>
          ) : (
            payouts.map((payout) => (
              <div
                key={payout.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-border p-3 text-[13px]"
              >
                <div className="min-w-0">
                  <p className="truncate font-semibold text-foreground">{payout.jobTitle}</p>
                  <p className="text-[12px] text-muted-foreground">
                    {payout.paidAt
                      ? formatDistanceToNowStrict(new Date(payout.paidAt), { addSuffix: true })
                      : earningsCopy.slipPending}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <Badge variant={payoutBadgeVariant[payout.status]}>{payout.status}</Badge>
                  <span className="font-semibold text-foreground">
                    {formatINR(payout.netPaise)}
                  </span>
                  <Link
                    href={`/creator/earnings/payouts/${payout.id}/slip` as Route}
                    className="font-semibold text-primary hover:underline"
                  >
                    {earningsCopy.viewSlip}
                  </Link>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function SummaryCard({
  label,
  value,
  loading,
}: {
  label: string;
  value: string | null;
  loading: boolean;
}) {
  return (
    <Card>
      <CardContent className="flex flex-col gap-1 p-4">
        <p className="text-[12px] text-muted-foreground">{label}</p>
        {loading || value === null ? (
          <Skeleton className="h-6 w-24" />
        ) : (
          <p className="text-[20px] font-bold text-foreground">{value}</p>
        )}
      </CardContent>
    </Card>
  );
}
