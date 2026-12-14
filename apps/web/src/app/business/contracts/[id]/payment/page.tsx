"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";

import { paymentPageCopy as copy } from "@/components/payments/copy";
import { PaymentBreakdown } from "@/components/payments/payment-breakdown";
import { PaymentProofForm } from "@/components/payments/payment-proof-form";
import { PaymentStatusBanner } from "@/components/payments/payment-status";
import { UpiPayCard } from "@/components/payments/upi-pay-card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { usePaymentPage } from "@/lib/api/payments";
import { cn } from "@/lib/utils";

import type { Route } from "next";
import type { ReactNode } from "react";

function Card({
  id,
  title,
  hint,
  children,
  className,
}: {
  id: string;
  title: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      aria-labelledby={id}
      className={cn("rounded-2xl border border-border bg-card p-4 sm:p-6", className)}
    >
      <h2 id={id} className="text-[16px] font-semibold text-foreground">
        {title}
      </h2>
      {hint ? <p className="mt-1 text-[13px] text-text-secondary">{hint}</p> : null}
      <div className="mt-4">{children}</div>
    </section>
  );
}

/**
 * /business/contracts/[id]/payment: breakdown, UPI QR / deep link / UPI ID, then the UTR and
 * screenshot. Also where a rejected payment is resubmitted (the PAYMENT_REJECTED notification
 * links here) and where a verified payment's invoice is downloaded.
 */
export default function ContractPaymentPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const { data: page, isLoading, isError, refetch } = usePaymentPage(id);
  const contractHref = `/business/contracts/${id}` as Route;

  if (isLoading) {
    return (
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-5">
        <Skeleton className="h-10 w-72" />
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
          <Skeleton className="h-80 rounded-2xl" />
          <Skeleton className="h-64 rounded-2xl" />
        </div>
      </div>
    );
  }
  if (isError || !page) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center gap-3 rounded-2xl border border-border bg-card px-6 py-12 text-center">
        <p className="text-[14px] text-text-secondary">{copy.notFound}</p>
        <Button variant="secondary" onClick={() => void refetch()}>
          {copy.retry}
        </Button>
      </div>
    );
  }

  const payable = page.contractStatus === "AWAITING_PAYMENT";

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-5">
      <div className="flex flex-col gap-2">
        <Link
          href={contractHref}
          className="inline-flex w-fit items-center gap-1.5 rounded text-[13px] font-medium text-text-secondary outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          {copy.back}
        </Link>
        <h1 className="font-display text-[24px] leading-8 font-bold text-foreground">
          {copy.title}
        </h1>
        <p className="text-[14px] text-text-secondary">
          <span className="font-medium text-foreground">{page.jobTitle}</span>
          <span aria-hidden="true"> · </span>
          {copy.subtitle(page.creatorName)}
        </p>
      </div>

      <PaymentStatusBanner page={page} />

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <aside className="lg:sticky lg:top-6 lg:order-2">
          <Card id="pay-breakdown" title={copy.breakdownTitle}>
            <PaymentBreakdown
              breakdown={page.breakdown}
              gstSplit={page.gstSplit}
              creatorName={page.creatorName}
            />
          </Card>
        </aside>

        <div className="flex flex-col gap-5 lg:order-1">
          {payable ? (
            <>
              <Card id="pay-upi" title={copy.stepPay}>
                <UpiPayCard page={page} />
              </Card>
              <Card id="pay-proof" title={copy.stepProof} hint={copy.stepProofHint}>
                <PaymentProofForm contractId={id} />
              </Card>
            </>
          ) : (
            <div className="flex flex-col items-start gap-3 rounded-2xl border border-border bg-card p-4 sm:p-6">
              {!page.latestPayment ? (
                <p className="text-[14px] text-text-secondary">{copy.notPayable}</p>
              ) : null}
              <div className="flex flex-wrap gap-2">
                <Button asChild variant="secondary">
                  <Link href={contractHref}>{copy.viewContract}</Link>
                </Button>
                <Button asChild variant="ghost">
                  <Link href="/business/payments">{copy.allPayments}</Link>
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
