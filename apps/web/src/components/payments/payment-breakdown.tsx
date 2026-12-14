import { formatINR, type GstSplit, type PaymentBreakdown as Breakdown } from "@aurevia/shared";

import { cn } from "@/lib/utils";

import { paymentPageCopy as copy } from "./copy";

function Row({
  label,
  value,
  strong,
  sub,
}: {
  label: string;
  value: string;
  strong?: boolean;
  sub?: boolean;
}) {
  return (
    <div className={cn("flex items-baseline justify-between gap-4", sub && "pl-3")}>
      <dt
        className={cn(
          strong ? "font-semibold text-foreground" : "text-text-secondary",
          sub && "text-[13px] text-muted-foreground",
        )}
      >
        {label}
      </dt>
      <dd
        className={cn(
          "tabular-nums",
          strong
            ? "font-display text-[20px] font-bold text-foreground"
            : "font-medium text-foreground",
          sub && "text-[13px] font-normal text-muted-foreground",
        )}
      >
        {value}
      </dd>
    </div>
  );
}

/** Creator fee + platform fee + GST (CGST/SGST or IGST) = total. */
export function PaymentBreakdown({
  breakdown,
  gstSplit,
  creatorName,
}: {
  breakdown: Breakdown;
  gstSplit: GstSplit;
  creatorName: string;
}) {
  return (
    <div className="flex flex-col gap-3">
      <dl className="flex flex-col gap-2.5 text-[14px]">
        <Row label={copy.creatorFee(creatorName)} value={formatINR(breakdown.amountPaise)} />
        <Row label={copy.platformFee} value={formatINR(breakdown.platformFeePaise)} />
        {gstSplit.mode === "INTRA" ? (
          <>
            <Row label={copy.cgst} value={formatINR(gstSplit.cgstPaise)} />
            <Row label={copy.sgst} value={formatINR(gstSplit.sgstPaise)} />
          </>
        ) : (
          <Row label={copy.igst} value={formatINR(gstSplit.igstPaise)} />
        )}
        <div className="my-1 border-t border-dashed border-border" />
        <Row label={copy.total} value={formatINR(breakdown.totalPaise)} strong />
      </dl>
      <p className="text-[12px] text-muted-foreground">{copy.gstNote}</p>
    </div>
  );
}
