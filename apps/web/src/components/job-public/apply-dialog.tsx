"use client";

import {
  applyToJobSchema,
  formatINRCompact,
  JOB_LIMITS,
  type PublicJobDetail,
} from "@aurevia/shared";
import { useQueryClient } from "@tanstack/react-query";
import {
  CalendarClock,
  CheckCircle2,
  Send,
  Sparkles,
  TriangleAlert,
  UserRound,
} from "lucide-react";
import { useId, useRef, useState, type SyntheticEvent } from "react";
import { toast } from "sonner";

import { closesLabel } from "@/components/jobs-board/public-job-card";
import { GRADIENT_BUTTON } from "@/components/portfolio/hero";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { FieldError, FieldLabel, fieldClass, Textarea } from "@/components/ui/input";
import { ApiError } from "@/lib/api/client";
import { useCreatorMe } from "@/lib/api/creator";
import { useApplyToJob } from "@/lib/api/jobs";
import { jobViewerKey } from "@/lib/api/public-jobs";
import { defaultQuote } from "@/lib/job-quote";
import { cn } from "@/lib/utils";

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
      <DialogContent
        title={copy.title}
        className="scrollbar-none max-h-[calc(100dvh-2rem)] max-w-2xl overflow-y-auto overscroll-contain rounded-3xl p-6 pt-7 sm:p-7 sm:pt-8 [&>h2]:font-display [&>h2]:text-[22px] [&>h2]:font-extrabold [&>h2]:tracking-tight"
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-1.5 bg-linear-to-r from-accent-500 via-violet-500 to-coral-500"
        />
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

const chipClass =
  "inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-pill border border-border bg-card px-3 text-[12.5px] font-medium text-text-secondary transition-colors hover:border-accent-300 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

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
  const remaining = JOB_LIMITS.messageMax - message.length;

  const addStarter = (text: string) => {
    setMessage((current) => (current.trim() ? `${current.trimEnd()}\n${text}` : text));
    if (errors.message) setErrors((e) => ({ ...e, message: undefined }));
    messageRef.current?.focus();
  };
  const setRupees = (paise: number) => {
    setQuoteText(String(Math.round(paise / 100)));
    if (errors.quote) setErrors((e) => ({ ...e, quote: undefined }));
  };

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
    <form noValidate onSubmit={onSubmit} className="mt-4 flex flex-col gap-5">
      {/* What you are applying to. */}
      <div className="flex items-center gap-3 rounded-2xl border border-border bg-muted/50 p-3.5 dark:bg-white/[0.04]">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-accent-500 via-violet-500 to-coral-500 font-display text-[16px] font-extrabold text-white shadow-md">
          {job.business.name.slice(0, 1)}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[14px] font-semibold text-foreground">
            {copy.jobLabel(job.title, job.business.name)}
          </span>
          <span className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-muted-foreground">
            <span>
              {copy.budgetLabel}{" "}
              <span className="font-semibold text-foreground tabular-nums">{range}</span>
            </span>
            <span suppressHydrationWarning className="inline-flex items-center gap-1">
              <CalendarClock className="size-3.5" aria-hidden="true" />
              {closesLabel(job.applyBy)}
            </span>
          </span>
        </span>
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex items-end justify-between gap-3">
          <FieldLabel htmlFor={ids.message}>{copy.messageLabel}</FieldLabel>
          <span
            className={cn(
              "text-[12px] tabular-nums",
              remaining < 50 ? "font-semibold text-coral-600" : "text-muted-foreground",
            )}
          >
            {message.length}/{JOB_LIMITS.messageMax}
          </span>
        </div>
        <Textarea
          ref={messageRef}
          id={ids.message}
          rows={6}
          maxLength={JOB_LIMITS.messageMax}
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          placeholder={copy.messagePlaceholder}
          aria-invalid={errors.message ? true : undefined}
          aria-describedby={errors.message ? `${ids.message}-error` : undefined}
          className="rounded-2xl text-[15px] leading-6"
        />
        {errors.message ? (
          <FieldError id={`${ids.message}-error`}>{errors.message}</FieldError>
        ) : null}
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 text-[12px] font-medium text-muted-foreground">
            <Sparkles className="size-3.5 text-accent-500" aria-hidden="true" />
            {copy.startersLabel}
          </span>
          {copy.starters.map((starter) => (
            <button
              key={starter}
              type="button"
              onClick={() => addStarter(starter)}
              className={cn(chipClass, "max-w-full")}
            >
              <span className="truncate">{starter}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <FieldLabel htmlFor={ids.quote}>{copy.quoteLabel}</FieldLabel>
        <div
          className={cn(
            fieldClass,
            "h-13 gap-2 rounded-2xl px-4",
            errors.quote && "border-destructive focus-within:ring-destructive/15",
            !errors.quote && quotePaise > 0 && !outside && "border-emerald-400/70",
            !errors.quote && outside && "border-amber-400/80",
          )}
        >
          <span className="font-display text-[18px] font-bold text-muted-foreground">₹</span>
          <input
            ref={quoteRef}
            id={ids.quote}
            inputMode="numeric"
            autoComplete="off"
            value={quoteValue}
            onChange={(event) => setQuoteText(event.target.value.replace(/[^\d]/g, "").slice(0, 9))}
            aria-invalid={errors.quote ? true : undefined}
            aria-describedby={errors.quote ? `${ids.quote}-error` : ids.quoteHint}
            className="h-full min-w-0 flex-1 bg-transparent font-display text-[20px] font-extrabold text-foreground tabular-nums outline-none"
          />
          {quotePaise > 0 && !errors.quote ? (
            outside ? (
              <TriangleAlert className="size-5 shrink-0 text-amber-500" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="size-5 shrink-0 text-emerald-500" aria-hidden="true" />
            )
          ) : null}
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={chipClass} onClick={() => setRupees(job.budgetMinPaise)}>
            {copy.quickMin}
            <span className="font-semibold text-foreground tabular-nums">
              {formatINRCompact(job.budgetMinPaise)}
            </span>
          </button>
          <button type="button" className={chipClass} onClick={() => setRupees(job.budgetMaxPaise)}>
            {copy.quickMax}
            <span className="font-semibold text-foreground tabular-nums">
              {formatINRCompact(job.budgetMaxPaise)}
            </span>
          </button>
          {quoteDefault.source === "rates" ? (
            <button
              type="button"
              className={chipClass}
              onClick={() => setRupees(quoteDefault.paise)}
            >
              {copy.quickRates}
              <span className="font-semibold text-foreground tabular-nums">
                {formatINRCompact(quoteDefault.paise)}
              </span>
            </button>
          ) : null}
        </div>
        {errors.quote ? (
          <FieldError id={`${ids.quote}-error`}>{errors.quote}</FieldError>
        ) : (
          <p
            id={ids.quoteHint}
            className={cn(
              "text-[12.5px]",
              outside ? "font-medium text-amber-700 dark:text-amber-300" : "text-muted-foreground",
            )}
          >
            {outside
              ? copy.outsideBudget(range)
              : quoteText === null
                ? quoteDefault.source === "rates"
                  ? copy.quoteFromRates
                  : copy.quoteFromBudget
                : quotePaise > 0
                  ? copy.withinBudget(range)
                  : null}
          </p>
        )}
      </div>

      <div className="flex flex-col-reverse gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="inline-flex items-center gap-1.5 text-[12px] text-muted-foreground">
          <UserRound className="size-3.5" aria-hidden="true" />
          {copy.attached}
        </p>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onDone}>
            {copy.cancel}
          </Button>
          <Button type="submit" loading={apply.isPending} className={GRADIENT_BUTTON}>
            <Send aria-hidden="true" />
            {copy.submit}
          </Button>
        </div>
      </div>
    </form>
  );
}
