"use client";

import { formatINR } from "@aurevia/shared";
import { AlertTriangle, ArrowRight } from "lucide-react";
import Link from "next/link";

import { paymentNextStepCopy as copy } from "@/components/payments/copy";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { usePaymentPage } from "@/lib/api/payments";

import type { Route } from "next";

/** Contract detail "next step" while awaiting payment: the total and a link to the pay page. */
export function PaymentSection({ contractId }: { contractId: string }) {
  const { data: page, isLoading } = usePaymentPage(contractId);
  if (isLoading || !page) return <Skeleton className="h-40 w-full rounded-2xl" />;

  const total = formatINR(page.breakdown.totalPaise);
  const rejected = page.latestPayment?.status === "REJECTED" ? page.latestPayment : null;

  return (
    <section
      aria-labelledby="next-step"
      className="rounded-2xl border border-primary-border bg-card p-4 ring-1 ring-primary-border sm:p-5"
    >
      <h2 id="next-step" className="text-[15px] font-semibold text-foreground">
        {copy.title}
      </h2>
      <p className="mt-1 text-[14px] text-text-secondary">{copy.body(total)}</p>
      {rejected ? (
        <p className="mt-3 flex gap-2 rounded-xl bg-destructive-soft p-3 text-[13px] text-destructive-soft-foreground">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {copy.rejected(rejected.rejectionReason)}
        </p>
      ) : null}
      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-border pt-4">
        <Button asChild>
          <Link href={`/business/contracts/${contractId}/payment` as Route}>
            {copy.pay(total)}
            <ArrowRight aria-hidden="true" />
          </Link>
        </Button>
        <p className="text-[12px] text-muted-foreground">
          {copy.breakdown(
            formatINR(page.breakdown.platformFeePaise),
            formatINR(page.breakdown.gstPaise),
          )}
        </p>
      </div>
    </section>
  );
}
