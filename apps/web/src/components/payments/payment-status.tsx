"use client";

import { formatISTDate, type PaymentPageView } from "@aurevia/shared";
import { AlertTriangle, CheckCircle2, Clock, FileDown } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { useOpenInvoicePdf } from "@/lib/api/payments";
import { cn } from "@/lib/utils";

import { paymentPageCopy as copy } from "./copy";

import type { ReactNode } from "react";

function Banner({
  tone,
  icon,
  title,
  children,
}: {
  tone: "info" | "warning" | "success";
  icon: ReactNode;
  title: string;
  children: ReactNode;
}) {
  return (
    <div
      role="status"
      className={cn(
        "flex gap-3 rounded-2xl border p-4",
        tone === "info" && "border-info-soft bg-info-soft/60",
        tone === "warning" && "border-destructive-soft bg-destructive-soft/50",
        tone === "success" && "border-success-soft bg-success-soft/60",
      )}
    >
      <span
        className={cn(
          "mt-0.5 shrink-0",
          tone === "info" && "text-info-soft-foreground",
          tone === "warning" && "text-destructive-soft-foreground",
          tone === "success" && "text-success-soft-foreground",
        )}
        aria-hidden="true"
      >
        {icon}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="text-[15px] font-semibold text-foreground">{title}</p>
        {children}
      </div>
    </div>
  );
}

export function InvoiceButton({
  invoiceId,
  label,
  ariaLabel,
  variant = "secondary",
}: {
  invoiceId: string;
  label: string;
  /** Distinguishes several "Download PDF" buttons in a list. */
  ariaLabel?: string;
  variant?: "secondary" | "ghost";
}) {
  const open = useOpenInvoicePdf();
  return (
    <Button
      type="button"
      size="sm"
      variant={variant}
      loading={open.isPending}
      aria-label={ariaLabel}
      onClick={() => open.mutate(invoiceId, { onError: () => toast.error(copy.invoiceFailed) })}
    >
      <FileDown aria-hidden="true" />
      {label}
    </Button>
  );
}

/** Where the latest UTR submission stands: under review, rejected (with reason) or verified. */
export function PaymentStatusBanner({ page }: { page: PaymentPageView }) {
  const latest = page.latestPayment;
  if (!latest) return null;
  const text = (t: string) => <p className="text-[13px] text-text-secondary">{t}</p>;

  if (latest.status === "SUBMITTED") {
    return (
      <Banner tone="info" icon={<Clock className="size-5" />} title={copy.underReview}>
        {text(copy.underReviewBody(latest.utr, formatISTDate(latest.createdAt)))}
      </Banner>
    );
  }
  if (latest.status === "REJECTED") {
    return (
      <Banner tone="warning" icon={<AlertTriangle className="size-5" />} title={copy.rejected}>
        {text(copy.rejectedBody(latest.utr))}
        {latest.rejectionReason ? (
          <p className="text-[13px] text-foreground">
            <span className="font-semibold">{copy.rejectedReason}: </span>
            {latest.rejectionReason}
          </p>
        ) : null}
        {page.contractStatus === "AWAITING_PAYMENT" ? text(copy.rejectedNext) : null}
      </Banner>
    );
  }
  return (
    <Banner tone="success" icon={<CheckCircle2 className="size-5" />} title={copy.verified}>
      {text(copy.verifiedBody(latest.utr))}
      {page.invoice ? (
        <div className="mt-2">
          <InvoiceButton invoiceId={page.invoice.id} label={copy.invoice(page.invoice.number)} />
        </div>
      ) : null}
    </Banner>
  );
}
