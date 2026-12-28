"use client";

import { formatINR, formatISTDate, JOB_LIMITS } from "@aurevia/shared";
import { format } from "date-fns";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { MessageButton } from "@/components/chat/message-button";
import { postUpdateCopy } from "@/components/contracts/post-update-copy";
import { PostUpdateForm } from "@/components/contracts/post-update-form";
import { ReviewForm, StarsReadOnly } from "@/components/contracts/review-form";
import { UpdatesList } from "@/components/contracts/updates-list";
import { ContractTimeline } from "@/components/jobs/contract-timeline";
import { DeliveryCard } from "@/components/jobs/delivery-card";
import { StatusBadge } from "@/components/jobs/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { FieldError, FieldLabel, Textarea } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useContractReviews } from "@/lib/api/contracts";
import { useContract, useSubmitDelivery } from "@/lib/api/jobs";

import { workDetailCopy, workDisputeCopy } from "../copy";

import type { ContractView } from "@aurevia/shared";
import type { Route } from "next";

const REVIEWABLE = new Set(["APPROVED", "PAYOUT_PENDING", "PAID_OUT"]);

/** After approval: review the business (once) and see their review of you. */
function ReviewCard({ contract }: { contract: ContractView }) {
  const reviews = useContractReviews(contract.id, true);
  const name = contract.business.businessName ?? "";
  const mine = reviews.data?.ofBusiness;
  const theirs = reviews.data?.ofCreator;
  return (
    <Card>
      <CardContent className="flex flex-col gap-4 p-5">
        <div>
          <h2 className="text-[15px] font-semibold text-foreground">
            {workDetailCopy.reviewTitle}
          </h2>
          {!mine ? (
            <p className="mt-0.5 text-[13px] text-muted-foreground">{workDetailCopy.reviewDone}</p>
          ) : null}
        </div>
        {reviews.isLoading ? (
          <Skeleton className="h-24 w-full" />
        ) : mine ? (
          <div className="flex flex-col gap-1">
            <p className="text-[13px] font-semibold text-foreground">{workDetailCopy.yourReview}</p>
            <StarsReadOnly rating={mine.rating} />
            {mine.text ? (
              <p className="text-[14px] whitespace-pre-line text-text-secondary">{mine.text}</p>
            ) : null}
          </div>
        ) : (
          <ReviewForm contractId={contract.id} side="business" name={name} />
        )}
        {theirs ? (
          <div className="flex flex-col gap-1 border-t border-border pt-4">
            <p className="text-[13px] font-semibold text-foreground">
              {workDetailCopy.theirReview}
            </p>
            <StarsReadOnly rating={theirs.rating} />
            {theirs.text ? (
              <p className="text-[14px] whitespace-pre-line text-text-secondary">{theirs.text}</p>
            ) : null}
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}

/** The dispute on this contract: why it was raised and, once an admin decided, the outcome. */
function DisputeCard({ dispute }: { dispute: NonNullable<ContractView["dispute"]> }) {
  return (
    <Card>
      <CardContent className="flex flex-col gap-3 p-5">
        <h2 className="text-[15px] font-semibold text-foreground">{workDisputeCopy.title}</h2>
        {dispute.status === "OPEN" ? (
          <p className="text-[13px] text-muted-foreground">{workDisputeCopy.open}</p>
        ) : null}
        <dl className="flex flex-col gap-3 rounded-xl bg-muted p-3 text-[13px]">
          <div>
            <dt className="text-[12px] text-muted-foreground">
              {workDisputeCopy.raisedBy[dispute.raisedBy]}{" "}
              {workDisputeCopy.on(formatISTDate(dispute.createdAt))}
            </dt>
            <dd className="mt-1 whitespace-pre-line text-foreground">{dispute.reason}</dd>
          </div>
          {dispute.resolution && dispute.resolvedAt ? (
            <div className="border-t border-border pt-3">
              <dt className="text-[12px] text-muted-foreground">
                {workDisputeCopy.outcome} ·{" "}
                {workDisputeCopy.decided(formatISTDate(dispute.resolvedAt))}
              </dt>
              <dd className="mt-1 font-semibold text-foreground">
                {workDisputeCopy.resolution[dispute.resolution]}
              </dd>
              {dispute.resolutionNote ? (
                <dd className="mt-1 whitespace-pre-line text-text-secondary">
                  {dispute.resolutionNote}
                </dd>
              ) : null}
            </div>
          ) : null}
        </dl>
      </CardContent>
    </Card>
  );
}

export default function WorkDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data: contract, isLoading } = useContract(id);

  if (isLoading || !contract) {
    return (
      <div className="mx-auto flex max-w-3xl flex-col gap-4">
        <Skeleton className="h-8 w-2/3" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  const canSubmitDelivery =
    contract.status === "ACTIVE" || contract.status === "REVISION_REQUESTED";

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          {contract.business.slug ? (
            <Link
              href={`/b/${contract.business.slug}` as Route}
              aria-label={workDetailCopy.viewBusiness(contract.business.businessName ?? "")}
              className="rounded text-[13px] font-medium text-muted-foreground outline-none hover:text-primary hover:underline focus-visible:ring-2 focus-visible:ring-ring"
            >
              {contract.business.businessName}
            </Link>
          ) : (
            <p className="text-[13px] font-medium text-muted-foreground">
              {contract.business.businessName}
            </p>
          )}
          <h1 className="font-display text-[20px] leading-7 font-bold text-foreground">
            {contract.title}
          </h1>
          <StatusBadge status={contract.status} className="mt-1.5" />
        </div>
        <MessageButton
          target={{ businessId: contract.business.id }}
          context={{ contractId: contract.id }}
          size="sm"
          ariaLabel={workDetailCopy.messageBusiness(contract.business.businessName ?? "")}
        />
      </div>

      {REVIEWABLE.has(contract.status) ? <ReviewCard contract={contract} /> : null}
      {contract.dispute ? <DisputeCard dispute={contract.dispute} /> : null}

      <div className="grid grid-cols-2 gap-3 text-[13px] sm:grid-cols-3">
        <Card>
          <CardContent className="p-4">
            <p className="text-muted-foreground">{workDetailCopy.agreed}</p>
            <p className="font-semibold text-foreground">{formatINR(contract.agreedPaise)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-muted-foreground">{workDetailCopy.deliverBy}</p>
            <p className="font-semibold text-foreground">
              {format(new Date(contract.deliverBy), "d MMM yyyy")}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-muted-foreground">{workDetailCopy.revisions}</p>
            <p className="font-semibold text-foreground">
              {workDetailCopy.revisionsUsed(contract.revisionCount, JOB_LIMITS.maxRevisions)}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="p-5">
          <h2 className="mb-3 text-[15px] font-semibold text-foreground">
            {workDetailCopy.timeline}
          </h2>
          <ContractTimeline timeline={contract.timeline} currentStatus={contract.status} />
        </CardContent>
      </Card>

      {contract.brief ? (
        <Card>
          <CardContent className="p-5">
            <h2 className="mb-2 text-[15px] font-semibold text-foreground">
              {postUpdateCopy.brief}
            </h2>
            <p className="text-[13px] leading-5 whitespace-pre-line text-text-secondary">
              {contract.brief}
            </p>
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardContent className="flex flex-col gap-4 p-5">
          <div>
            <h2 className="text-[15px] font-semibold text-foreground">{postUpdateCopy.title}</h2>
            {canSubmitDelivery ? (
              <p className="mt-0.5 text-[13px] text-muted-foreground">{postUpdateCopy.hint}</p>
            ) : null}
          </div>
          {canSubmitDelivery ? <PostUpdateForm contractId={contract.id} /> : null}
          <UpdatesList
            updates={contract.updates}
            empty={postUpdateCopy.none}
            imageAlt={postUpdateCopy.updateImageAlt}
            processing={postUpdateCopy.processing}
          />
        </CardContent>
      </Card>

      {canSubmitDelivery ? <SubmitDeliveryForm contractId={contract.id} /> : null}

      <div>
        <h2 className="mb-3 text-[15px] font-semibold text-foreground">
          {workDetailCopy.deliveries}
        </h2>
        {contract.deliveries.length === 0 ? (
          <p className="text-[13px] text-muted-foreground">{workDetailCopy.noDeliveries}</p>
        ) : (
          <div className="flex flex-col gap-2">
            {contract.deliveries.map((delivery) => (
              <DeliveryCard key={delivery.id} delivery={delivery} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function SubmitDeliveryForm({ contractId }: { contractId: string }) {
  const [links, setLinks] = useState("");
  const [note, setNote] = useState("");
  const [linksError, setLinksError] = useState<string | null>(null);
  const submit = useSubmitDelivery(contractId);

  const onSubmit = () => {
    const linkList = links
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    if (linkList.length === 0 && !note.trim()) {
      setLinksError(workDetailCopy.needAtLeastOneLink);
      return;
    }
    setLinksError(null);
    submit.mutate(
      { links: linkList, mediaIds: [], note: note.trim() || undefined },
      {
        onSuccess: () => {
          toast.success(workDetailCopy.submitSuccess);
          setLinks("");
          setNote("");
        },
        onError: () => {
          toast.error(workDetailCopy.submitError);
        },
      },
    );
  };

  return (
    <Card>
      <CardContent className="flex flex-col gap-4 p-5">
        <h2 className="text-[15px] font-semibold text-foreground">{workDetailCopy.submitTitle}</h2>
        <div>
          <FieldLabel htmlFor="links">{workDetailCopy.linksLabel}</FieldLabel>
          <Textarea
            id="links"
            value={links}
            onChange={(e) => {
              setLinks(e.target.value);
            }}
            placeholder={workDetailCopy.linksPlaceholder}
            aria-invalid={linksError ? true : undefined}
          />
          {linksError ? (
            <FieldError>{linksError}</FieldError>
          ) : (
            <p className="mt-1.5 text-[12px] text-muted-foreground">{workDetailCopy.linksHint}</p>
          )}
        </div>
        <div>
          <FieldLabel htmlFor="note">{workDetailCopy.noteLabel}</FieldLabel>
          <Textarea
            id="note"
            value={note}
            onChange={(e) => {
              setNote(e.target.value);
            }}
            placeholder={workDetailCopy.notePlaceholder}
          />
        </div>
        <Button onClick={onSubmit} loading={submit.isPending} className="self-start">
          {workDetailCopy.submit}
        </Button>
      </CardContent>
    </Card>
  );
}
