"use client";

import { formatINR } from "@aurevia/shared";
import { useParams } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { ContractTimeline } from "@/components/jobs/contract-timeline";
import { DeliveryCard } from "@/components/jobs/delivery-card";
import { StatusBadge } from "@/components/jobs/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { FieldError, FieldLabel, Input, Textarea } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useReviewDelivery } from "@/lib/api/business";
import { useContract } from "@/lib/api/jobs";
import { useImageUpload } from "@/lib/api/media";
import { usePaymentPage, useSubmitPayment } from "@/lib/api/payments";

import { contractDetailCopy, paymentCopy, reviewCopy } from "../../copy";

import type { DeliveryView, ReviewDeliveryInput } from "@aurevia/shared";

export default function BusinessContractDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data: contract, isLoading } = useContract(id);

  if (isLoading || !contract) {
    return (
      <div className="mx-auto flex max-w-2xl flex-col gap-4">
        <Skeleton className="h-8 w-2/3" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[13px] font-medium text-muted-foreground">
            {contract.creator.displayName ?? contract.creator.username}
          </p>
          <h1 className="font-display text-[20px] leading-7 font-bold text-foreground">
            {contract.job.title}
          </h1>
        </div>
        <StatusBadge status={contract.status} />
      </div>

      {contract.status === "AWAITING_PAYMENT" ? (
        <PaymentSection contractId={id} />
      ) : contract.status === "DELIVERED" ? (
        <ReviewSection contractId={id} delivery={contract.deliveries[0]} />
      ) : (
        <Card>
          <CardContent className="p-5">
            <h2 className="mb-3 text-[15px] font-semibold text-foreground">
              {contractDetailCopy.status}
            </h2>
            <ContractTimeline timeline={contract.timeline} currentStatus={contract.status} />
          </CardContent>
        </Card>
      )}

      {contract.deliveries.length > 0 && contract.status !== "DELIVERED" ? (
        <div>
          <h2 className="mb-2 text-[15px] font-semibold text-foreground">
            {contractDetailCopy.deliveryHistory}
          </h2>
          <div className="flex flex-col gap-2">
            {contract.deliveries.map((delivery) => (
              <DeliveryCard key={delivery.id} delivery={delivery} />
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function PaymentSection({ contractId }: { contractId: string }) {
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

function ReviewSection({
  contractId,
  delivery,
}: {
  contractId: string;
  delivery: DeliveryView | undefined;
}) {
  const review = useReviewDelivery(contractId);
  const [requestingRevision, setRequestingRevision] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [feedbackError, setFeedbackError] = useState<string | null>(null);

  const submit = (action: ReviewDeliveryInput["action"]) => {
    if (action === "REQUEST_REVISION" && !feedback.trim()) {
      setFeedbackError(reviewCopy.feedbackLabel);
      return;
    }
    setFeedbackError(null);
    review.mutate(
      { action, feedback: feedback.trim() || undefined },
      {
        onSuccess: () => {
          toast.success(
            action === "APPROVE" ? reviewCopy.approveSuccess : reviewCopy.revisionSuccess,
          );
        },
        onError: () => {
          toast.error(reviewCopy.reviewError);
        },
      },
    );
  };

  return (
    <Card>
      <CardContent className="flex flex-col gap-4 p-5">
        <h2 className="text-[15px] font-semibold text-foreground">{reviewCopy.latestDelivery}</h2>
        {delivery ? <DeliveryCard delivery={delivery} /> : null}

        {requestingRevision ? (
          <div>
            <FieldLabel htmlFor="feedback">{reviewCopy.feedbackLabel}</FieldLabel>
            <Textarea
              id="feedback"
              value={feedback}
              onChange={(e) => {
                setFeedback(e.target.value);
              }}
              placeholder={reviewCopy.feedbackPlaceholder}
              aria-invalid={feedbackError ? true : undefined}
            />
            {feedbackError ? <FieldError>{feedbackError}</FieldError> : null}
          </div>
        ) : null}

        <div className="flex gap-2">
          <Button
            type="button"
            variant="secondary"
            loading={review.isPending && requestingRevision}
            onClick={() => {
              if (requestingRevision) submit("REQUEST_REVISION");
              else setRequestingRevision(true);
            }}
          >
            {reviewCopy.requestRevision}
          </Button>
          <Button
            type="button"
            loading={review.isPending && !requestingRevision}
            onClick={() => {
              submit("APPROVE");
            }}
          >
            {reviewCopy.approve}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
