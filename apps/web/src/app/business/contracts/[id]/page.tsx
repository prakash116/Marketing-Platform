"use client";

import {
  CONTRACT_TRANSITIONS,
  JOB_LIMITS,
  deliverableLabel,
  formatINRCompact,
  formatISTDate,
  type ContractView,
  type DeliveryView,
} from "@aurevia/shared";
import {
  AlertTriangle,
  ArrowLeft,
  BadgeCheck,
  Ban,
  ExternalLink,
  MessageSquare,
  MoreHorizontal,
} from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";

import { MessageButton } from "@/components/chat/message-button";
import {
  ContractActionDialog,
  type ContractDialogKind,
} from "@/components/contracts/contract-dialogs";
import { contractDetailCopy as copy, contractStatusLabel } from "@/components/contracts/copy";
import { MediaGrid } from "@/components/contracts/media-grid";
import { PaymentSection } from "@/components/contracts/payment-section";
import { ReviewForm, StarsReadOnly } from "@/components/contracts/review-form";
import { UpdatesList } from "@/components/contracts/updates-list";
import { ContractTimeline } from "@/components/jobs/contract-timeline";
import { StatusBadge } from "@/components/jobs/status-badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { useContractReviews } from "@/lib/api/contracts";
import { useContract } from "@/lib/api/jobs";
import { cn, initials } from "@/lib/utils";

import type { Route } from "next";
import type { ReactNode } from "react";

const BRIEF_PREVIEW = 320;
const REVIEWABLE = new Set(["APPROVED", "PAYOUT_PENDING", "PAID_OUT"]);

function Section({
  id,
  title,
  children,
  className,
}: {
  id: string;
  title: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      aria-labelledby={id}
      className={cn("rounded-2xl border border-border bg-card p-4 sm:p-5", className)}
    >
      <h2 id={id} className="mb-3 text-[15px] font-semibold text-foreground">
        {title}
      </h2>
      {children}
    </section>
  );
}

function Delivery({ delivery, showFeedback }: { delivery: DeliveryView; showFeedback: boolean }) {
  return (
    <div className="flex flex-col gap-3">
      <p className="text-[12px] text-muted-foreground">
        {copy.deliveredOn(formatISTDate(delivery.createdAt))}
      </p>
      {delivery.note ? (
        <div>
          <p className="sr-only">{copy.note}</p>
          <p className="text-[14px] leading-5 whitespace-pre-line text-foreground">
            {delivery.note}
          </p>
        </div>
      ) : null}
      {delivery.links.length ? (
        <ul className="flex flex-col gap-1" aria-label={copy.links}>
          {delivery.links.map((link) => (
            <li key={link}>
              <a
                href={link}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex max-w-full items-center gap-1.5 text-[13px] font-medium text-primary hover:underline"
              >
                <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{link}</span>
              </a>
            </li>
          ))}
        </ul>
      ) : null}
      <MediaGrid media={delivery.media} alt={copy.imageAlt} processing={copy.processing} />
      {showFeedback && delivery.feedback ? (
        <div className="rounded-xl bg-warning-soft p-3">
          <p className="text-[12px] font-semibold text-warning-soft-foreground">{copy.feedback}</p>
          <p className="mt-0.5 text-[13px] whitespace-pre-line text-warning-soft-foreground">
            {delivery.feedback}
          </p>
        </div>
      ) : null}
    </div>
  );
}

/** The dispute as raised and, once an admin has decided, the outcome with their written note. */
function DisputeDetails({ dispute }: { dispute: NonNullable<ContractView["dispute"]> }) {
  return (
    <dl className="mt-3 flex flex-col gap-3 rounded-xl bg-muted p-3 text-[13px]">
      <div>
        <dt className="text-[12px] text-muted-foreground">
          {copy.disputeBy[dispute.raisedBy]} · {formatISTDate(dispute.createdAt)}
        </dt>
        <dd className="mt-1 whitespace-pre-line text-foreground">{dispute.reason}</dd>
      </div>
      {dispute.resolution && dispute.resolvedAt ? (
        <div className="border-t border-border pt-3">
          <dt className="text-[12px] text-muted-foreground">
            {copy.disputeOutcome} · {copy.disputeDecided(formatISTDate(dispute.resolvedAt))}
          </dt>
          <dd className="mt-1 font-semibold text-foreground">
            {copy.resolution[dispute.resolution]}
          </dd>
          {dispute.resolutionNote ? (
            <dd className="mt-1 whitespace-pre-line text-text-secondary">
              {dispute.resolutionNote}
            </dd>
          ) : null}
        </div>
      ) : null}
    </dl>
  );
}

/** What the business should do (or know) right now, by status. */
function NextStep({
  contract,
  onAction,
}: {
  contract: ContractView;
  onAction: (kind: ContractDialogKind) => void;
}) {
  const name = contract.creator.displayName ?? contract.creator.username ?? "";
  const reviews = useContractReviews(contract.id, REVIEWABLE.has(contract.status));
  const info = (text: string) => <p className="text-[14px] text-text-secondary">{text}</p>;

  switch (contract.status) {
    case "AWAITING_PAYMENT":
      return <PaymentSection contractId={contract.id} />;
    case "PAYMENT_SUBMITTED":
      return (
        <Section id="next-step" title={copy.nextStep}>
          {info(copy.paymentSubmitted)}
          <Button asChild variant="secondary" size="sm" className="mt-3">
            <Link href={`/business/contracts/${contract.id}/payment` as Route}>
              {copy.viewPayment}
            </Link>
          </Button>
        </Section>
      );
    case "ACTIVE":
      return (
        <Section id="next-step" title={copy.nextStep}>
          {info(copy.inProgress(formatISTDate(contract.deliverBy)))}
        </Section>
      );
    case "REVISION_REQUESTED":
      return (
        <Section id="next-step" title={copy.nextStep}>
          {info(copy.revisionInProgress)}
        </Section>
      );
    case "DELIVERED": {
      const latest = contract.deliveries[0];
      const left = JOB_LIMITS.maxRevisions - contract.revisionCount;
      return (
        <Section
          id="next-step"
          title={copy.latestDelivery}
          className="border-primary-border ring-1 ring-primary-border"
        >
          {latest ? <Delivery delivery={latest} showFeedback={false} /> : null}
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-4">
            <Button onClick={() => onAction("approve")}>{copy.approve}</Button>
            <Button
              variant="secondary"
              disabled={left <= 0}
              onClick={() => onAction("request-revision")}
            >
              {copy.requestRevision}
            </Button>
            <p className="text-[12px] text-muted-foreground">{copy.revisionsLeft(left)}</p>
          </div>
        </Section>
      );
    }
    case "CANCELLED":
      return (
        <Section id="next-step" title={copy.nextStep}>
          {info(copy.cancelled)}
        </Section>
      );
    case "DISPUTED":
      return (
        <Section id="next-step" title={contractStatusLabel.DISPUTED}>
          {info(copy.disputed)}
          {contract.dispute ? <DisputeDetails dispute={contract.dispute} /> : null}
        </Section>
      );
    case "REFUNDED":
      return (
        <Section id="next-step" title={contractStatusLabel.REFUNDED}>
          {info(copy.refunded)}
          {contract.dispute ? <DisputeDetails dispute={contract.dispute} /> : null}
        </Section>
      );
    default: {
      // APPROVED / PAYOUT_PENDING / PAID_OUT: done; leave (or show) the review.
      const mine = reviews.data?.ofCreator;
      const theirs = reviews.data?.ofBusiness;
      return (
        <Section id="next-step" title={contractStatusLabel[contract.status]}>
          {info(copy.approved)}
          <div className="mt-4 border-t border-border pt-4">
            {reviews.isLoading ? (
              <Skeleton className="h-24 w-full" />
            ) : mine ? (
              <div className="flex flex-col gap-1">
                <p className="text-[13px] font-semibold text-foreground">{copy.yourReview}</p>
                <StarsReadOnly rating={mine.rating} />
                {mine.text ? (
                  <p className="text-[14px] whitespace-pre-line text-text-secondary">{mine.text}</p>
                ) : null}
              </div>
            ) : (
              <ReviewForm contractId={contract.id} side="creator" name={name} />
            )}
            {theirs ? (
              <div className="mt-4 flex flex-col gap-1 border-t border-border pt-4">
                <p className="text-[13px] font-semibold text-foreground">{copy.theirReview}</p>
                <StarsReadOnly rating={theirs.rating} />
                {theirs.text ? (
                  <p className="text-[14px] whitespace-pre-line text-text-secondary">
                    {theirs.text}
                  </p>
                ) : null}
              </div>
            ) : null}
          </div>
        </Section>
      );
    }
  }
}

/**
 * /business/contracts/[id] — status, the next step (pay / review the delivery / review the
 * creator), progress updates, delivery history, facts, brief and timeline. Cancel (before
 * payment) and dispute live in the "…" menu; Message opens the chat.
 */
export default function BusinessContractDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data: contract, isLoading, isError } = useContract(id);
  const [dialog, setDialog] = useState<ContractDialogKind | null>(null);
  const [briefOpen, setBriefOpen] = useState(false);

  const back = (
    <Link
      href="/business/contracts"
      className="inline-flex items-center gap-1.5 self-start text-[13px] font-medium text-muted-foreground hover:text-foreground"
    >
      <ArrowLeft className="size-4" aria-hidden="true" />
      {copy.back}
    </Link>
  );

  if (isLoading) {
    return (
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-5" aria-busy="true">
        {back}
        <span className="sr-only">{copy.loading}</span>
        <Skeleton className="h-10 w-2/3" />
        <Skeleton className="h-48 w-full rounded-2xl" />
      </div>
    );
  }
  if (isError || !contract) {
    return (
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-5">
        {back}
        <p className="rounded-2xl border border-border bg-card p-6 text-[14px] text-muted-foreground">
          {copy.notFound}
        </p>
      </div>
    );
  }

  const name = contract.creator.displayName ?? contract.creator.username ?? "";
  const next = CONTRACT_TRANSITIONS[contract.status];
  const canCancel = contract.status === "AWAITING_PAYMENT";
  const canDispute = next.includes("DISPUTED");
  const brief = contract.brief ?? "";
  const longBrief = brief.length > BRIEF_PREVIEW;
  const shownBrief =
    longBrief && !briefOpen ? `${brief.slice(0, BRIEF_PREVIEW).trimEnd()}…` : brief;
  // The latest delivery shows in "Next step" while it awaits review; the rest is history.
  const history =
    contract.status === "DELIVERED" ? contract.deliveries.slice(1) : contract.deliveries;

  const facts: [string, ReactNode][] = [
    [copy.amount, formatINRCompact(contract.agreedPaise)],
    [copy.due, formatISTDate(contract.deliverBy)],
    [copy.revisions, copy.revisionsUsed(contract.revisionCount, JOB_LIMITS.maxRevisions)],
    [
      copy.source,
      contract.job ? (
        <Link
          href={`/business/jobs/${contract.job.id}` as Route}
          className="text-primary hover:underline"
        >
          {copy.sourceJob}
        </Link>
      ) : (
        copy.sourceOffer
      ),
    ],
  ];

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-5">
      {back}

      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-display text-[24px] leading-8 font-bold text-foreground">
              {contract.title}
            </h1>
            <StatusBadge status={contract.status} label={contractStatusLabel[contract.status]} />
          </div>
          <div className="mt-2 flex items-center gap-2">
            <Avatar className="size-7">
              <AvatarImage src={contract.creator.avatarUrl ?? undefined} alt="" />
              <AvatarFallback className="text-[11px]">{initials(name || "?")}</AvatarFallback>
            </Avatar>
            {contract.creator.username ? (
              <Link
                href={`/c/${contract.creator.username}` as Route}
                className="text-[14px] font-medium text-foreground hover:underline"
              >
                {name}
              </Link>
            ) : (
              <span className="text-[14px] font-medium text-foreground">{name}</span>
            )}
            {contract.creator.isVerified ? (
              <BadgeCheck className="size-4 text-primary" aria-label={copy.verified} />
            ) : null}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {contract.conversationId ? (
            <Button variant="secondary" asChild>
              <Link href={`/business/messages?c=${contract.conversationId}` as Route}>
                <MessageSquare aria-hidden="true" />
                {copy.message}
              </Link>
            </Button>
          ) : (
            // A contract always allows chat: this opens (creates) the conversation.
            <MessageButton
              target={{ creatorId: contract.creator.id }}
              context={{ contractId: contract.id }}
              label={copy.message}
            />
          )}
          {canCancel || canDispute ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="secondary" size="icon" aria-label={copy.more}>
                  <MoreHorizontal aria-hidden="true" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {canCancel ? (
                  <DropdownMenuItem variant="destructive" onSelect={() => setDialog("cancel")}>
                    <Ban aria-hidden="true" />
                    {copy.cancel}
                  </DropdownMenuItem>
                ) : null}
                {canDispute ? (
                  <DropdownMenuItem variant="destructive" onSelect={() => setDialog("dispute")}>
                    <AlertTriangle aria-hidden="true" />
                    {copy.dispute}
                  </DropdownMenuItem>
                ) : null}
              </DropdownMenuContent>
            </DropdownMenu>
          ) : null}
        </div>
      </header>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex min-w-0 flex-col gap-5">
          <NextStep contract={contract} onAction={setDialog} />

          <Section id="updates" title={copy.updates}>
            <UpdatesList
              updates={contract.updates}
              empty={copy.noUpdates}
              imageAlt={copy.updateImageAlt}
              processing={copy.processing}
            />
          </Section>

          {history.length ? (
            <Section id="history" title={copy.history}>
              <ol className="flex flex-col divide-y divide-border">
                {history.map((d) => (
                  <li key={d.id} className="py-4 first:pt-0 last:pb-0">
                    <Delivery delivery={d} showFeedback />
                  </li>
                ))}
              </ol>
            </Section>
          ) : null}
        </div>

        <aside className="flex flex-col gap-5">
          <Section id="facts" title={copy.facts}>
            <dl className="grid grid-cols-2 gap-3 text-[13px] lg:grid-cols-1">
              {facts.map(([label, value]) => (
                <div key={label}>
                  <dt className="text-[12px] text-muted-foreground">{label}</dt>
                  <dd className="font-medium text-foreground">{value}</dd>
                </div>
              ))}
              {contract.deliverables.length ? (
                <div className="col-span-2 lg:col-span-1">
                  <dt className="text-[12px] text-muted-foreground">{copy.deliverables}</dt>
                  <dd className="mt-1 flex flex-wrap gap-1.5">
                    {contract.deliverables.map((d) => (
                      <span
                        key={d}
                        className="rounded-md bg-muted px-2 py-0.5 text-[12px] font-medium text-text-secondary"
                      >
                        {deliverableLabel(d)}
                      </span>
                    ))}
                  </dd>
                </div>
              ) : null}
            </dl>
          </Section>

          {brief ? (
            <Section id="brief" title={copy.brief}>
              <p
                id="contract-brief"
                className="text-[13px] leading-5 whitespace-pre-line text-text-secondary"
              >
                {shownBrief}
              </p>
              {longBrief ? (
                <button
                  type="button"
                  className="mt-2 text-[13px] font-medium text-primary hover:underline"
                  aria-expanded={briefOpen}
                  aria-controls="contract-brief"
                  onClick={() => setBriefOpen((v) => !v)}
                >
                  {briefOpen ? copy.showLess : copy.showMore}
                </button>
              ) : null}
            </Section>
          ) : null}

          <Section id="timeline" title={copy.timeline}>
            <ContractTimeline timeline={contract.timeline} currentStatus={contract.status} />
          </Section>
        </aside>
      </div>

      {dialog ? (
        <ContractActionDialog
          contractId={contract.id}
          kind={dialog}
          onClose={() => setDialog(null)}
        />
      ) : null}
    </div>
  );
}
