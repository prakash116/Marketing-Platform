"use client";

import {
  applyToJobSchema,
  formatINRCompact,
  JOB_LIMITS,
  type PublicJobDetail,
} from "@aurevia/shared";
import { useQueryClient } from "@tanstack/react-query";
import { useId, useRef, useState, type SyntheticEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { FieldError, FieldLabel, Input, Textarea } from "@/components/ui/input";
import { ApiError } from "@/lib/api/client";
import { useCreatorMe } from "@/lib/api/creator";
import { useApplyToJob } from "@/lib/api/jobs";
import { jobViewerKey } from "@/lib/api/public-jobs";
import { defaultQuote } from "@/lib/job-quote";

import { jobPageCopy } from "./copy";

const copy = jobPageCopy.apply;

/**
 * Message + quote. The quote starts from the creator's rate card (or the top of the budget)
 * and is typed in whole rupees; the API takes paise. Errors focus the first bad field.
 */
export function ApplyDialog({
  job,
  open,
  onOpenChange,
}: {
  job: PublicJobDetail;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title={copy.title} className="max-w-lg">
        {/* Mounted only while open, so each opening starts from fresh defaults. */}
        {open ? <ApplyForm job={job} onDone={() => onOpenChange(false)} /> : null}
      </DialogContent>
    </Dialog>
  );
}

/** A typed quote outside the job’s budget range (an empty field is not). */
function outsideBudget(
  quotePaise: number,
  job: Pick<PublicJobDetail, "budgetMinPaise" | "budgetMaxPaise">,
): boolean {
  if (quotePaise <= 0) return false;
  return quotePaise < job.budgetMinPaise || quotePaise > job.budgetMaxPaise;
}

function ApplyForm({ job, onDone }: { job: PublicJobDetail; onDone: () => void }) {
  const queryClient = useQueryClient();
  const apply = useApplyToJob(job.id);
  const { data: me } = useCreatorMe();
  const quoteDefault = defaultQuote(job, me?.rates);
  const ids = { message: useId(), quote: useId(), quoteHint: useId() };
  const messageRef = useRef<HTMLTextAreaElement>(null);
  const quoteRef = useRef<HTMLInputElement>(null);

  const [message, setMessage] = useState("");
  // `null` until the creator types: keeps following the rate card once it loads.
  const [quoteText, setQuoteText] = useState<string | null>(null);
  const quoteValue = quoteText ?? String(Math.round(quoteDefault.paise / 100));
  const [errors, setErrors] = useState<{ message?: string; quote?: string }>({});

  const quotePaise = Number(quoteValue.replace(/[^\d]/g, "") || "0") * 100;
  const outside = outsideBudget(quotePaise, job);
  const range = jobPageCopy.budgetRange(
    formatINRCompact(job.budgetMinPaise),
    formatINRCompact(job.budgetMaxPaise),
  );

  const onSubmit = (event: SyntheticEvent) => {
    event.preventDefault();
    const parsed = applyToJobSchema.safeParse({ message, quotePaise });
    if (!parsed.success) {
      const issues = parsed.error.issues;
      const next = {
        message: issues.some((i) => i.path[0] === "message") ? copy.messageRequired : undefined,
        quote: issues.find((i) => i.path[0] === "quotePaise")
          ? copy.quoteRange(
              formatINRCompact(JOB_LIMITS.budgetMinPaise),
              formatINRCompact(JOB_LIMITS.budgetMaxPaise),
            )
          : undefined,
      };
      setErrors(next);
      (next.message ? messageRef : quoteRef).current?.focus();
      return;
    }
    setErrors({});
    apply.mutate(parsed.data, {
      onSuccess: () => {
        toast.success(copy.success);
        void queryClient.invalidateQueries({ queryKey: jobViewerKey(job.id) });
        onDone();
      },
      onError: (error) => toast.error(error instanceof ApiError ? error.message : copy.failed),
    });
  };

  return (
    <form noValidate onSubmit={onSubmit} className="mt-1 flex flex-col gap-4">
      <p className="text-[13px] text-muted-foreground">
        {copy.jobLabel(job.title, job.business.name)}
      </p>
      <div className="flex flex-col gap-1.5">
        <FieldLabel htmlFor={ids.message}>{copy.messageLabel}</FieldLabel>
        <Textarea
          ref={messageRef}
          id={ids.message}
          rows={5}
          maxLength={JOB_LIMITS.messageMax}
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          placeholder={copy.messagePlaceholder}
          aria-invalid={errors.message ? true : undefined}
          aria-describedby={errors.message ? `${ids.message}-error` : undefined}
        />
        <div className="flex justify-between gap-3">
          {errors.message ? (
            <FieldError id={`${ids.message}-error`}>{errors.message}</FieldError>
          ) : (
            <span />
          )}
          <span className="text-[12px] text-muted-foreground tabular-nums">
            {message.length}/{JOB_LIMITS.messageMax}
          </span>
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <FieldLabel htmlFor={ids.quote}>{copy.quoteLabel}</FieldLabel>
        <Input
          ref={quoteRef}
          id={ids.quote}
          inputMode="numeric"
          autoComplete="off"
          value={quoteValue}
          onChange={(event) => setQuoteText(event.target.value.replace(/[^\d]/g, "").slice(0, 9))}
          aria-invalid={errors.quote ? true : undefined}
          aria-describedby={errors.quote ? `${ids.quote}-error` : ids.quoteHint}
        />
        {errors.quote ? (
          <FieldError id={`${ids.quote}-error`}>{errors.quote}</FieldError>
        ) : (
          <p id={ids.quoteHint} className="text-[12px] text-muted-foreground">
            {outside
              ? copy.outsideBudget(range)
              : quoteText === null
                ? quoteDefault.source === "rates"
                  ? copy.quoteFromRates
                  : copy.quoteFromBudget
                : null}
          </p>
        )}
      </div>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="secondary" onClick={onDone}>
          {copy.cancel}
        </Button>
        <Button type="submit" loading={apply.isPending}>
          {copy.submit}
        </Button>
      </div>
    </form>
  );
}
