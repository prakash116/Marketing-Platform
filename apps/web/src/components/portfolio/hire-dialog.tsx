"use client";

import { type Deliverable, deliverableLabel, formatINR } from "@aurevia/shared";
import { Briefcase, Check, Loader2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { hireModeCopy, sendOfferCopy } from "@/components/offers/copy";
import { OfferSent } from "@/components/offers/send-offer-dialog";
import { SendOfferForm } from "@/components/offers/send-offer-form";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { FieldLabel, Textarea } from "@/components/ui/input";
import { useBusinessJobs, useInviteCreator } from "@/lib/api/business";
import { cn } from "@/lib/utils";

import { hireCopy } from "./copy";

export interface HireDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  creatorName: string;
  /** `PublicCreatorProfile.inviteId`. */
  inviteId: string;
  /** Pre-selected from a rate-card row (T18); shown in the message draft. */
  deliverable?: Deliverable | null;
  /** That row's price: pre-fills the direct offer amount (T23). */
  pricePaise?: number | null;
}

type HireMode = "invite" | "offer";

/**
 * "Hire me" for a signed-in business, two ways: invite the creator to one of its open jobs
 * (businesses with none get a link to post one), or send a direct offer with no job post.
 * A rate-card row pre-fills both. Only mounted for the business role.
 */
export function HireDialog({
  open,
  onOpenChange,
  creatorName,
  inviteId,
  deliverable,
  pricePaise,
}: HireDialogProps) {
  const [mode, setMode] = useState<HireMode>("invite");
  const [offerSent, setOfferSent] = useState(false);
  const jobs = useBusinessJobs("OPEN");
  const [jobId, setJobId] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);
  const invite = useInviteCreator(jobId ?? "");
  const items = jobs.data?.data ?? [];
  const draft = deliverable ? hireCopy.draftFor(deliverableLabel(deliverable, null)) : "";

  const send = () => {
    if (!jobId) return;
    invite.mutate(
      { creatorId: inviteId, message: (message || draft).trim() || undefined },
      { onSuccess: () => setSent(true) },
    );
  };

  const change = (next: boolean) => {
    if (!next) {
      setMode("invite");
      setOfferSent(false);
    }
    onOpenChange(next);
  };

  return (
    <Dialog open={open} onOpenChange={change}>
      <DialogContent
        title={hireCopy.title(creatorName)}
        className={mode === "offer" ? "max-h-[90dvh] max-w-xl overflow-y-auto" : undefined}
      >
        <div
          role="radiogroup"
          aria-label={hireModeCopy.label}
          className="mt-3 grid grid-cols-2 gap-1 rounded-xl bg-muted p-1"
        >
          {(["invite", "offer"] as const).map((m) => (
            <button
              key={m}
              type="button"
              role="radio"
              aria-checked={mode === m}
              onClick={() => setMode(m)}
              className={cn(
                "h-9 rounded-lg text-[13px] font-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                mode === m
                  ? "bg-card text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {hireModeCopy[m]}
            </button>
          ))}
        </div>
        {mode === "offer" ? (
          offerSent ? (
            <OfferSent creatorName={creatorName} onDone={() => change(false)} />
          ) : (
            <>
              <p className="mt-3 mb-4 text-[13px] text-muted-foreground">
                {sendOfferCopy.subtitle}
              </p>
              <SendOfferForm
                creatorId={inviteId}
                rate={deliverable && pricePaise ? { deliverable, pricePaise } : null}
                onSent={() => setOfferSent(true)}
                onCancel={() => change(false)}
              />
            </>
          )
        ) : (
          <>
            <p className="mt-3 mb-4 text-[13px] text-muted-foreground">{hireCopy.subtitle}</p>
            {sent ? (
              <div className="flex flex-col items-center gap-3 py-6 text-center" role="status">
                <span className="flex size-12 items-center justify-center rounded-full bg-success-soft text-success">
                  <Check className="size-6" aria-hidden="true" />
                </span>
                <p className="text-[15px] font-semibold text-foreground">{hireCopy.sentTitle}</p>
                <p className="text-[13px] text-muted-foreground">
                  {hireCopy.sentBody(creatorName)}
                </p>
                <Button variant="secondary" onClick={() => onOpenChange(false)}>
                  {hireCopy.done}
                </Button>
              </div>
            ) : jobs.isLoading ? (
              <p className="flex items-center gap-2 py-6 text-[13px] text-muted-foreground">
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />{" "}
                {hireCopy.loadingJobs}
              </p>
            ) : items.length === 0 ? (
              <div className="flex flex-col gap-3 py-4">
                <p className="text-[14px] text-text-secondary">{hireCopy.noJobs}</p>
                <Button asChild>
                  <Link href="/business/jobs/new">{hireCopy.postJob}</Link>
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
                <fieldset className="flex flex-col gap-2">
                  <legend className="mb-1 text-[13px] font-semibold text-foreground">
                    {hireCopy.pickJob}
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
                          name="job"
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
                            {job.applicantCount
                              ? ` · ${hireCopy.applicants(job.applicantCount)}`
                              : ""}
                          </span>
                        </span>
                      </label>
                    );
                  })}
                </fieldset>

                <div>
                  <FieldLabel htmlFor="hire-message">{hireCopy.messageLabel}</FieldLabel>
                  <Textarea
                    id="hire-message"
                    rows={3}
                    maxLength={500}
                    value={message}
                    placeholder={draft || hireCopy.messagePlaceholder}
                    onChange={(event) => setMessage(event.target.value)}
                  />
                </div>

                {invite.isError ? (
                  <p role="alert" className="text-[13px] font-medium text-destructive">
                    {invite.error instanceof Error ? invite.error.message : hireCopy.failed}
                  </p>
                ) : null}

                <div className="flex justify-end gap-2">
                  <Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>
                    {hireCopy.cancel}
                  </Button>
                  <Button type="submit" disabled={!jobId || invite.isPending}>
                    {invite.isPending ? (
                      <Loader2 className="animate-spin" aria-hidden="true" />
                    ) : null}
                    {hireCopy.sendInvite}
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
