"use client";

import { formatINR, type PaymentPageView } from "@aurevia/shared";
import { Check, Copy, Smartphone } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

import { paymentPageCopy as copy } from "./copy";

/**
 * UPI QR (scan from another phone), a "Pay with UPI app" deep link (on phones) and the UPI ID
 * to copy, all for the exact total. The QR encodes the same `upi://pay` link as the button.
 */
export function UpiPayCard({ page }: { page: PaymentPageView }) {
  const [copied, setCopied] = useState(false);
  const total = formatINR(page.breakdown.totalPaise);

  const copyUpiId = async () => {
    try {
      await navigator.clipboard.writeText(page.companyUpiId);
      setCopied(true);
      toast.success(copy.copied);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error(copy.copyFailed);
    }
  };

  return (
    <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
      <div className="flex shrink-0 justify-center">
        <div className="rounded-2xl border border-border bg-white p-3 shadow-sm">
          <QRCodeSVG
            value={page.qrData}
            size={176}
            marginSize={0}
            level="M"
            role="img"
            aria-label={copy.qrAlt(total)}
          />
        </div>
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-4">
        <p className="text-[13px] text-text-secondary">{copy.stepPayHint}</p>

        <div className="flex flex-col gap-1.5 sm:hidden">
          <Button asChild size="lg" className="w-full">
            <a href={page.upiLink}>
              <Smartphone aria-hidden="true" />
              {copy.payWithApp(total)}
            </a>
          </Button>
          <p className="text-center text-[12px] text-muted-foreground">{copy.payWithAppHint}</p>
        </div>

        <dl className="flex flex-col gap-3 rounded-xl bg-muted p-3 text-[13px]">
          <div>
            <dt className="text-[12px] text-muted-foreground">{copy.upiId}</dt>
            <dd className="mt-0.5 flex items-center justify-between gap-2">
              <span className="truncate font-mono text-[14px] font-semibold text-foreground select-all">
                {page.companyUpiId}
              </span>
              <Button type="button" size="sm" variant="secondary" onClick={() => void copyUpiId()}>
                {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
                {copy.copy}
              </Button>
            </dd>
          </div>
          <div>
            <dt className="text-[12px] text-muted-foreground">{copy.payee}</dt>
            <dd className="mt-0.5 font-medium text-foreground">{page.companyUpiName}</dd>
          </div>
        </dl>
        <p className="text-[12px] font-medium text-warning-soft-foreground">
          {copy.amountExact(total)}
        </p>
      </div>
    </div>
  );
}
