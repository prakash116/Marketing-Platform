"use client";

import { formatINR } from "@aurevia/shared";
import { useState } from "react";
import { toast } from "sonner";

import { paymentCopy } from "@/app/business/copy";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { FieldError, FieldLabel, Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useImageUpload } from "@/lib/api/media";
import { usePaymentPage, useSubmitPayment } from "@/lib/api/payments";

/** UPI payment + UTR/screenshot proof for a contract awaiting payment (moved as-is; T25 reworks it). */
export function PaymentSection({ contractId }: { contractId: string }) {
  const { data: page, isLoading } = usePaymentPage(contractId);
  const submit = useSubmitPayment(contractId);
  const upload = useImageUpload();
  const [utr, setUtr] = useState("");
  const [screenshotMediaId, setScreenshotMediaId] = useState<string | undefined>(undefined);
  const [utrError, setUtrError] = useState<string | null>(null);

  if (isLoading || !page) return <Skeleton className="h-40 w-full" />;

  const onSubmit = () => {
    if (!/^[A-Za-z0-9]{6,30}$/.test(utr.trim())) {
      setUtrError(paymentCopy.utrLabel);
      return;
    }
    setUtrError(null);
    submit.mutate(
      { utr: utr.trim(), screenshotMediaId },
      {
        onSuccess: () => {
          toast.success(paymentCopy.success);
        },
        onError: () => {
          toast.error(paymentCopy.error);
        },
      },
    );
  };

  return (
    <Card>
      <CardContent className="flex flex-col gap-4 p-5">
        <h2 className="text-[15px] font-semibold text-foreground">{paymentCopy.title}</h2>
        <dl className="flex flex-col gap-1.5 text-[13px]">
          <Row label={paymentCopy.amount} value={formatINR(page.breakdown.amountPaise)} />
          <Row label={paymentCopy.platformFee} value={formatINR(page.breakdown.platformFeePaise)} />
          <Row label={paymentCopy.gst} value={formatINR(page.breakdown.gstPaise)} />
          <Row label={paymentCopy.total} value={formatINR(page.breakdown.totalPaise)} bold />
        </dl>
        <a
          href={page.upiLink}
          className="inline-flex h-11 items-center justify-center rounded-lg bg-primary text-[14px] font-semibold text-primary-foreground"
        >
          {paymentCopy.payWith}
        </a>

        <div>
          <FieldLabel htmlFor="utr">{paymentCopy.utrLabel}</FieldLabel>
          <Input
            id="utr"
            value={utr}
            onChange={(e) => {
              setUtr(e.target.value);
            }}
            aria-invalid={utrError ? true : undefined}
          />
          {utrError ? <FieldError>{utrError}</FieldError> : null}
        </div>

        <div>
          <FieldLabel htmlFor="screenshot">{paymentCopy.screenshotLabel}</FieldLabel>
          <input
            id="screenshot"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              upload.mutate(
                { file, purpose: "VERIFICATION" },
                { onSuccess: (media) => setScreenshotMediaId(media.id) },
              );
            }}
          />
          {upload.isPending ? (
            <p className="mt-1 text-[12px] text-muted-foreground">{paymentCopy.uploading}</p>
          ) : null}
        </div>

        <Button onClick={onSubmit} loading={submit.isPending} className="self-start">
          {paymentCopy.submit}
        </Button>
      </CardContent>
    </Card>
  );
}

function Row({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <div className="flex items-center justify-between">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className={bold ? "font-semibold text-foreground" : "text-foreground"}>{value}</dd>
    </div>
  );
}
