"use client";

import { formatINR, JOB_LIMITS, type BulkInviteResult } from "@aurevia/shared";
import { Briefcase, Check, Info, Loader2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { FieldLabel, Textarea } from "@/components/ui/input";
import { useBulkInvite, useBusinessJobs } from "@/lib/api/business";
import { ApiError } from "@/lib/api/client";
import { cn } from "@/lib/utils";

import { bulkInviteCopy as copy } from "./copy";

import type { Route } from "next";

/**
 * Invite several creators (a shortlist selection) to one open job in a single request, then
 * show who was invited and who was skipped (already applied / already invited / gone).
 */
export function BulkInviteDialog({
  open,
  onOpenChange,
  creatorIds,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  creatorIds: string[];
}) {
  const jobs = useBusinessJobs("OPEN");
  const invite = useBulkInvite();
  const [jobId, setJobId] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [result, setResult] = useState<BulkInviteResult | null>(null);
  const items = jobs.data?.data ?? [];
  const n = creatorIds.length;

  const send = () => {
    if (!jobId) return;
    invite.mutate(
      { jobId, creatorIds, message: message.trim() || undefined },
      { onSuccess: (response) => setResult(response.data) },
    );
  };

  const skipped = result
    ? [
        { n: result.alreadyApplied.length, label: copy.alreadyApplied },
        { n: result.alreadyInvited.length, label: copy.alreadyInvited },
        { n: result.notFound.length, label: copy.notFound },
      ].filter((s) => s.n > 0)
    : [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title={result ? copy.resultTitle : copy.title(n)}>
        {result ? (
          <div className="flex flex-col gap-4 pt-4" role="status">
            <p className="flex items-center gap-2 text-[15px] font-semibold text-foreground">
              <span className="flex size-8 items-center justify-center rounded-full bg-success-soft text-success">
                <Check className="size-4" aria-hidden="true" />
              </span>
              {copy.invited(result.invited.length)}
            </p>
            {skipped.length ? (
              <ul className="flex flex-col gap-1.5 rounded-xl bg-muted px-4 py-3 text-[13px] text-text-secondary">
                {skipped.map((s) => (
                  <li key={s.label(s.n)} className="flex items-center gap-2">
                    <Info className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                    {s.label(s.n)}
                  </li>
                ))}
              </ul>
            ) : null}
            <div className="flex justify-end gap-2">
              {jobId ? (
                <Button variant="secondary" asChild>
                  <Link href={`/business/jobs/${jobId}` as Route}>{copy.viewJob}</Link>
                </Button>
              ) : null}
              <Button onClick={() => onOpenChange(false)}>{copy.done}</Button>
            </div>
          </div>
        ) : (
          <>
            <p className="mt-1 mb-4 text-[13px] text-muted-foreground">{copy.subtitle}</p>
            {jobs.isLoading ? (
              <p className="flex items-center gap-2 py-6 text-[13px] text-muted-foreground">
                <Loader2 className="size-4 animate-spin" aria-hidden="true" /> {copy.loadingJobs}
              </p>
            ) : items.length === 0 ? (
              <div className="flex flex-col gap-3 py-4">
                <p className="text-[14px] text-text-secondary">{copy.noJobs}</p>
                <Button asChild>
                  <Link href="/business/jobs/new">{copy.postJob}</Link>
                </Button>
              </div>
            ) : (
              <form
                className="flex flex-col gap-4"
                onSubmit={(event) => {
                  event.preventDefault();
                  send();
                }}
              >
                <fieldset className="flex max-h-64 flex-col gap-2 overflow-y-auto">
                  <legend className="mb-1 text-[13px] font-semibold text-foreground">
                    {copy.pickJob}
                  </legend>
                  {items.map((job) => {
                    const selected = job.id === jobId;
                    return (
                      <label
                        key={job.id}
                        className={cn(
                          "flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition-colors",
                          selected
                            ? "border-primary bg-primary-soft"
                            : "border-border bg-card hover:bg-muted",
                        )}
                      >
                        <input
                          type="radio"
                          name="bulk-job"
                          value={job.id}
                          checked={selected}
                          onChange={() => setJobId(job.id)}
                          aria-label={job.title}
                          className="mt-1 accent-primary"
                        />
                        <span className="min-w-0">
                          <span className="flex items-center gap-1.5 text-[14px] font-semibold text-foreground">
                            <Briefcase
                              className="size-3.5 shrink-0 text-muted-foreground"
                              aria-hidden="true"
                            />
                            <span className="truncate">{job.title}</span>
                          </span>
                          <span className="block text-[12px] text-muted-foreground">
                            {formatINR(job.budgetMinPaise)} – {formatINR(job.budgetMaxPaise)}
                            {job.applicantCount ? ` · ${copy.applicants(job.applicantCount)}` : ""}
                          </span>
                        </span>
                      </label>
                    );
                  })}
                </fieldset>

                <div>
                  <FieldLabel htmlFor="bulk-invite-message">{copy.messageLabel}</FieldLabel>
                  <Textarea
                    id="bulk-invite-message"
                    rows={3}
                    maxLength={JOB_LIMITS.messageMax}
                    value={message}
                    placeholder={copy.messagePlaceholder}
                    onChange={(event) => setMessage(event.target.value)}
                  />
                </div>

                {invite.isError ? (
                  <p role="alert" className="text-[13px] font-medium text-destructive">
                    {invite.error instanceof ApiError ? invite.error.message : copy.failed}
                  </p>
                ) : null}

                <div className="flex justify-end gap-2">
                  <Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>
                    {copy.cancel}
                  </Button>
                  <Button type="submit" disabled={!jobId || invite.isPending}>
                    {invite.isPending ? (
                      <Loader2 className="animate-spin" aria-hidden="true" />
                    ) : null}
                    {copy.send(n)}
                  </Button>
                </div>
              </form>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
