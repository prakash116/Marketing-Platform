"use client";

import { formatINR } from "@aurevia/shared";
import { format } from "date-fns";
import { Printer } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";

import { earningsCopy } from "@/components/earnings/copy";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { usePayoutSlip } from "@/lib/api/earnings";
import { cn } from "@/lib/utils";

export default function PayoutSlipPage() {
  const { id } = useParams<{ id: string }>();
  const { data: slip, isLoading } = usePayoutSlip(id);

  if (isLoading || !slip) {
    return (
      <div className="mx-auto flex max-w-2xl flex-col gap-3">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl">
      {/*
        Printing this page should print only the slip, not the dashboard shell (sidebar/header/
        bottom nav) that `app/creator/layout.tsx` always wraps every /creator/** page in. Rather
        than reach into that shared shell component, the classic self-contained trick: hide
        everything in the document, then re-reveal only this page's own "print-area" subtree.
      */}
      <style>{`
        @media print {
          body * { visibility: hidden; }
          .print-area, .print-area * { visibility: visible; }
          .print-area { position: absolute; top: 0; left: 0; width: 100%; }
        }
      `}</style>

      <div className="mb-4 flex items-center justify-between print:hidden">
        <Link
          href="/creator/earnings"
          className="text-[13px] font-semibold text-primary hover:underline"
        >
          ← {earningsCopy.slipBack}
        </Link>
        <Button
          size="sm"
          variant="secondary"
          onClick={() => {
            window.print();
          }}
        >
          <Printer aria-hidden="true" />
          {earningsCopy.slipPrint}
        </Button>
      </div>

      <div className="print-area rounded-xl border border-border bg-card p-8 print:border-0 print:p-0 print:shadow-none">
        <div className="flex items-start justify-between border-b border-border pb-4">
          <div>
            <p className="font-display text-[20px] font-bold text-foreground">Aurevia</p>
            <p className="text-[12px] text-muted-foreground">{earningsCopy.slipTitle}</p>
          </div>
          <div className="text-right text-[12px] text-muted-foreground">
            <p>#{slip.payoutId.slice(-8).toUpperCase()}</p>
            <p>{format(new Date(slip.createdAt), "d MMM yyyy")}</p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-4 text-[13px]">
          <div>
            <p className="text-muted-foreground">{earningsCopy.slipJob}</p>
            <p className="font-semibold text-foreground">{slip.jobTitle}</p>
          </div>
          <div>
            <p className="text-muted-foreground">{earningsCopy.slipBusiness}</p>
            <p className="font-semibold text-foreground">{slip.businessName ?? "—"}</p>
          </div>
        </div>

        <dl className="mt-6 flex flex-col gap-2 border-t border-border pt-4 text-[13px]">
          <Row label={earningsCopy.gross} value={formatINR(slip.grossPaise)} />
          <Row label={earningsCopy.commission} value={`− ${formatINR(slip.commissionPaise)}`} />
          <Row label={earningsCopy.tds} value={`− ${formatINR(slip.tdsPaise)}`} />
          <Row
            label={earningsCopy.net}
            value={formatINR(slip.netPaise)}
            className="border-t border-border pt-2 text-[15px] font-bold"
          />
        </dl>

        <div className="mt-6 flex flex-col gap-1 border-t border-border pt-4 text-[13px]">
          <Row label={earningsCopy.slipUtr} value={slip.utr ?? earningsCopy.slipPending} />
          <Row
            label={earningsCopy.slipPaidOn}
            value={slip.paidAt ? format(new Date(slip.paidAt), "d MMM yyyy, p") : "—"}
          />
        </div>
      </div>
    </div>
  );
}

function Row({ label, value, className }: { label: string; value: string; className?: string }) {
  return (
    <div className={cn("flex items-center justify-between text-foreground", className)}>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-semibold">{value}</dd>
    </div>
  );
}
