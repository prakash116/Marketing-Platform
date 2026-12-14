"use client";

import { BUSINESS_DELETION, type BusinessDeletionBlockers } from "@aurevia/shared";
import { AlertTriangle, ArrowRight, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { toast } from "sonner";

import { RESTORE_PATH } from "@/components/business-shell/business-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogClose, DialogContent } from "@/components/ui/dialog";
import { FieldLabel, Input, Textarea } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useBusinessDeletion, useDeleteBusiness } from "@/lib/api/account";
import { ApiError } from "@/lib/api/client";

import { businessSettingsCopy } from "./copy";

import type { Route } from "next";

const copy = businessSettingsCopy.danger;
const DAYS = BUSINESS_DELETION.restoreWindowDays;

const BLOCKER_LINKS: Record<keyof BusinessDeletionBlockers, { href: Route; label: string }> = {
  jobsWithHires: { href: "/business/jobs", label: copy.viewJobs },
  activeContracts: { href: "/business/contracts", label: copy.viewContracts },
  pendingPayments: { href: "/business/payments", label: copy.viewPayments },
};

/**
 * Danger zone: soft delete with a 30-day restore window. Blocked while anything is in
 * progress (hires on open jobs, active contracts, payments awaiting verification).
 */
export function DeleteSection() {
  const status = useBusinessDeletion();
  const [open, setOpen] = useState(false);

  const blockers = status.data
    ? (Object.entries(status.data.blockers) as [keyof BusinessDeletionBlockers, number][]).filter(
        ([, count]) => count > 0,
      )
    : [];

  return (
    <Card className="border-destructive/40">
      <CardHeader>
        <CardTitle className="text-destructive-soft-foreground">{copy.title}</CardTitle>
        <p className="text-[13px] text-text-secondary">{copy.body(DAYS)}</p>
      </CardHeader>
      <CardContent>
        {status.isPending ? (
          <Skeleton className="h-10 w-48" />
        ) : status.isError ? (
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-[13px] text-destructive">{copy.loadFailed}</p>
            <Button variant="secondary" size="sm" onClick={() => void status.refetch()}>
              {copy.retry}
            </Button>
          </div>
        ) : blockers.length ? (
          <div className="rounded-xl border border-warning-border bg-warning-soft p-4">
            <p className="flex items-center gap-2 text-[14px] font-semibold text-warning-soft-foreground">
              <AlertTriangle className="size-4" aria-hidden="true" />
              {copy.blockedTitle}
            </p>
            <p className="mt-1 text-[13px] text-text-secondary">{copy.blockedBody}</p>
            <ul className="mt-2 flex flex-col gap-1.5">
              {blockers.map(([key, count]) => (
                <li key={key} className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[13px] text-foreground">{copy.blockers[key](count)}</span>
                  <Link
                    href={BLOCKER_LINKS[key].href}
                    className="inline-flex items-center gap-1 text-[13px] font-semibold text-primary hover:underline"
                  >
                    {BLOCKER_LINKS[key].label}
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <Button variant="destructive" onClick={() => setOpen(true)}>
            <Trash2 aria-hidden="true" />
            {copy.action}
          </Button>
        )}
      </CardContent>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent title={copy.dialogTitle} className="max-w-lg">
          {open ? <DeleteForm onCancel={() => setOpen(false)} /> : null}
        </DialogContent>
      </Dialog>
    </Card>
  );
}

function DeleteForm({ onCancel }: { onCancel: () => void }) {
  const id = useId();
  const router = useRouter();
  const remove = useDeleteBusiness();
  const [reason, setReason] = useState("");
  const [word, setWord] = useState("");
  const confirmed = word.trim().toUpperCase() === copy.confirmWord;

  return (
    <form
      className="mt-3 flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (!confirmed) return;
        remove.mutate(
          { reason: reason.trim() || undefined },
          {
            onSuccess: () => router.replace(RESTORE_PATH),
            onError: (error) =>
              toast.error(
                error instanceof ApiError && error.code === "ACCOUNT_DELETE_BLOCKED"
                  ? copy.blocked
                  : copy.failed,
              ),
          },
        );
      }}
    >
      <div>
        <p className="text-[13px] font-semibold text-foreground">{copy.whatHappens}</p>
        <ul className="mt-1.5 list-disc space-y-1 pl-5 text-[13px] text-text-secondary">
          {copy.consequences.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
        <p className="mt-2 text-[13px] font-medium text-foreground">{copy.restoreNote(DAYS)}</p>
      </div>
      <div>
        <FieldLabel htmlFor={`${id}-reason`}>{copy.reasonLabel}</FieldLabel>
        <Textarea
          id={`${id}-reason`}
          value={reason}
          maxLength={BUSINESS_DELETION.reasonMax}
          placeholder={copy.reasonPlaceholder}
          onChange={(event) => setReason(event.target.value)}
          className="min-h-20"
        />
      </div>
      <div>
        <FieldLabel htmlFor={`${id}-confirm`}>{copy.confirmLabel(copy.confirmWord)}</FieldLabel>
        <Input
          id={`${id}-confirm`}
          value={word}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          onChange={(event) => setWord(event.target.value)}
        />
      </div>
      <div className="flex flex-wrap justify-end gap-2">
        <DialogClose asChild>
          <Button type="button" variant="secondary" onClick={onCancel}>
            {copy.cancel}
          </Button>
        </DialogClose>
        <Button
          type="submit"
          variant="destructive"
          disabled={!confirmed}
          loading={remove.isPending}
        >
          {copy.confirm}
        </Button>
      </div>
    </form>
  );
}
