"use client";

import {
  type AdminDisputeItem,
  DisputeResolution,
  formatINR,
  formatISTDate,
  resolveDisputeSchema,
} from "@aurevia/shared";
import { ExternalLink, Scale } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";

import { contractStatusLabel } from "@/components/contracts/copy";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogClose, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { FieldError, FieldLabel, Input, Textarea } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { env } from "@/config/env";
import { useOpenDisputes, useResolveDispute } from "@/lib/api/disputes";
import { cn } from "@/lib/utils";

import { adminDisputesCopy as copy } from "../copy";

import type { Route } from "next";

const unoptimized = env.NEXT_PUBLIC_APP_ENV === "development";
const RESOLUTIONS = [
  DisputeResolution.RESUME,
  DisputeResolution.RELEASE,
  DisputeResolution.REFUND,
] as const;

/**
 * /admin/disputes — every contract parked in DISPUTED, oldest first, with the reason, the
 * evidence, what was agreed and paid, and one dialog to decide it: resume, release for payout,
 * or refund (which asks for the UTR of the transfer back). Both sides get the written note.
 */
export default function AdminDisputesPage() {
  const { data, isLoading } = useOpenDisputes();

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-5">
      <header className="flex flex-col gap-1">
        <h1 className="font-display text-[22px] leading-7 font-bold text-foreground">
          {copy.title}
        </h1>
        <p className="text-[13px] text-muted-foreground">{copy.subtitle}</p>
      </header>

      {isLoading ? (
        <Skeleton className="h-40 w-full" />
      ) : data && data.data.length > 0 ? (
        <ul className="flex flex-col gap-3">
          {data.data.map((item) => (
            <li key={item.id}>
              <DisputeCard item={item} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="flex items-center gap-2 text-[13px] text-muted-foreground">
          <Scale className="size-4" aria-hidden="true" />
          {copy.empty}
        </p>
      )}
    </div>
  );
}

function DisputeCard({ item }: { item: AdminDisputeItem }) {
  return (
    <Card>
      <CardContent className="flex flex-col gap-4 p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-[15px] font-semibold text-foreground">{item.title}</p>
            <p className="truncate text-[12px] text-muted-foreground">
              {copy.parties(item.creatorName, item.businessName)}
            </p>
            <p className="mt-1 text-[12px] text-muted-foreground">
              {copy.raisedBy[item.raisedBy]} {copy.raisedOn(formatISTDate(item.createdAt))}
              {item.statusBefore ? (
                <>
                  <span aria-hidden="true"> · </span>
                  {copy.statusBefore(contractStatusLabel[item.statusBefore])}
                </>
              ) : null}
              <span aria-hidden="true"> · </span>
              {copy.deliveries(item.deliveries)}
            </p>
          </div>
          <dl className="flex shrink-0 gap-4 text-right text-[12px] text-muted-foreground">
            <div>
              <dt>{copy.agreed}</dt>
              <dd className="font-semibold text-foreground tabular-nums">
                {formatINR(item.agreedPaise)}
              </dd>
            </div>
            <div>
              <dt>{item.paidPaise === null ? copy.notPaid : copy.paid}</dt>
              <dd className="font-semibold text-foreground tabular-nums">
                {item.paidPaise === null ? "—" : formatINR(item.paidPaise)}
              </dd>
            </div>
          </dl>
        </div>

        <p className="rounded-xl bg-muted p-3 text-[13px] whitespace-pre-line text-foreground">
          {item.reason}
        </p>

        {item.evidence.length > 0 ? (
          <div>
            <p className="mb-2 text-[12px] font-semibold text-muted-foreground">{copy.evidence}</p>
            <ul className="flex flex-wrap gap-2">
              {item.evidence.map((media, index) =>
                media.url ? (
                  <li key={media.id}>
                    <a
                      href={media.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="relative block size-20 overflow-hidden rounded-lg border border-border"
                    >
                      <Image
                        src={media.thumbUrl ?? media.url}
                        alt={copy.evidenceAlt(index + 1)}
                        fill
                        sizes="80px"
                        unoptimized={unoptimized}
                        className="object-cover"
                      />
                    </a>
                  </li>
                ) : null,
              )}
            </ul>
          </div>
        ) : null}

        <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
          <Button asChild variant="secondary" size="sm">
            <Link href={`/business/contracts/${item.contractId}` as Route} target="_blank">
              <ExternalLink aria-hidden="true" />
              {copy.openContract}
            </Link>
          </Button>
          <div className="flex-1" />
          <ResolveDialog item={item} />
        </div>
      </CardContent>
    </Card>
  );
}

function ResolveDialog({ item }: { item: AdminDisputeItem }) {
  const [open, setOpen] = useState(false);
  const [resolution, setResolution] = useState<DisputeResolution>(DisputeResolution.RESUME);
  const [note, setNote] = useState("");
  const [refundUtr, setRefundUtr] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const resolve = useResolveDispute();

  const parsed = resolveDisputeSchema.safeParse({
    resolution,
    note,
    refundUtr: resolution === DisputeResolution.REFUND ? refundUtr : undefined,
  });
  const issues = parsed.success ? [] : parsed.error.issues;
  const issueFor = (field: string) => issues.find((issue) => issue.path[0] === field);
  const noteError = submitted && issueFor("note") ? copy.noteShort : null;
  const utrError = submitted && issueFor("refundUtr") ? copy.refundUtrInvalid : null;
  const refundDisabled = item.paidPaise === null;

  const submit = () => {
    setSubmitted(true);
    if (!parsed.success) return;
    resolve.mutate(
      { disputeId: item.id, ...parsed.data },
      {
        onSuccess: () => {
          toast.success(copy.success);
          setOpen(false);
        },
        onError: () => {
          toast.error(copy.error);
        },
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">{copy.decide}</Button>
      </DialogTrigger>
      <DialogContent title={copy.decideTitle(item.title)}>
        <div className="mt-4 flex flex-col gap-4">
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1 text-[13px] font-semibold text-foreground">
              {copy.outcomeLabel}
            </legend>
            {RESOLUTIONS.map((value) => {
              const option = copy.outcomes[value];
              const disabled = value === DisputeResolution.REFUND && refundDisabled;
              const hint =
                value === DisputeResolution.REFUND
                  ? copy.outcomes.REFUND.hint(formatINR(item.paidPaise ?? 0))
                  : (option.hint as string);
              const inputId = `resolution-${item.id}-${value}`;
              return (
                <label
                  key={value}
                  htmlFor={inputId}
                  className={cn(
                    "grid cursor-pointer grid-cols-[auto_1fr] gap-x-3 rounded-xl border p-3 text-[13px] transition-colors",
                    resolution === value
                      ? "border-primary bg-primary-soft/40"
                      : "border-border hover:bg-muted",
                    disabled && "cursor-not-allowed opacity-50",
                  )}
                >
                  <input
                    id={inputId}
                    type="radio"
                    name={`resolution-${item.id}`}
                    value={value}
                    checked={resolution === value}
                    disabled={disabled}
                    onChange={() => {
                      setResolution(value);
                    }}
                    className="row-span-2 mt-0.5 accent-primary"
                  />
                  <span className="font-semibold text-foreground">{option.label}</span>
                  <span className="text-muted-foreground">{hint}</span>
                </label>
              );
            })}
          </fieldset>

          {resolution === DisputeResolution.REFUND ? (
            <div>
              <FieldLabel htmlFor={`refund-utr-${item.id}`}>{copy.refundUtrLabel}</FieldLabel>
              <Input
                id={`refund-utr-${item.id}`}
                value={refundUtr}
                aria-invalid={Boolean(utrError)}
                onChange={(e) => {
                  setRefundUtr(e.target.value);
                }}
              />
              {utrError ? <FieldError>{utrError}</FieldError> : null}
            </div>
          ) : null}

          <div>
            <FieldLabel htmlFor={`note-${item.id}`}>{copy.noteLabel}</FieldLabel>
            <Textarea
              id={`note-${item.id}`}
              value={note}
              placeholder={copy.notePlaceholder}
              aria-invalid={Boolean(noteError)}
              onChange={(e) => {
                setNote(e.target.value);
              }}
            />
            {noteError ? <FieldError>{noteError}</FieldError> : null}
          </div>

          <Button loading={resolve.isPending} onClick={submit}>
            {copy.confirm}
          </Button>
          <DialogClose asChild>
            <Button variant="ghost">{copy.cancel}</Button>
          </DialogClose>
        </div>
      </DialogContent>
    </Dialog>
  );
}
