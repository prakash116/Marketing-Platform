"use client";

import { formatINR, JOB_LIMITS } from "@aurevia/shared";
import { format } from "date-fns";
import { useParams } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { postUpdateCopy } from "@/components/contracts/post-update-copy";
import { PostUpdateForm } from "@/components/contracts/post-update-form";
import { UpdatesList } from "@/components/contracts/updates-list";
import { ContractTimeline } from "@/components/jobs/contract-timeline";
import { DeliveryCard } from "@/components/jobs/delivery-card";
import { StatusBadge } from "@/components/jobs/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { FieldError, FieldLabel, Textarea } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useContract, useSubmitDelivery } from "@/lib/api/jobs";

import { workDetailCopy } from "../copy";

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
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[13px] font-medium text-muted-foreground">
            {contract.business.businessName}
          </p>
          <h1 className="font-display text-[20px] leading-7 font-bold text-foreground">
            {contract.title}
          </h1>
        </div>
        <StatusBadge status={contract.status} />
      </div>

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
