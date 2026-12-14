"use client";

import {
  APPLICANT_SORTS,
  formatFollowers,
  formatINRCompact,
  formatISTDate,
  type ApplicantSort,
  type ApplicantView,
  type ApplicationStatus,
  type BusinessJobDetail,
} from "@aurevia/shared";
import { BadgeCheck, MessageSquare, Star } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { StatusBadge } from "@/components/jobs/status-badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useActOnApplicant, useApplicants } from "@/lib/api/business";
import { useStartConversation } from "@/lib/api/chat";
import { ApiError } from "@/lib/api/client";
import { cn, initials } from "@/lib/utils";

import { jobDetailCopy as copy } from "./copy";

import type { Route } from "next";

const FILTERS = ["all", "APPLIED", "SHORTLISTED", "HIRED", "REJECTED"] as const;
type Filter = (typeof FILTERS)[number];
type Action = "SHORTLIST" | "REJECT" | "HIRE";

function nameOf(a: ApplicantView) {
  return a.creator.displayName ?? a.creator.username ?? "";
}

/** Where a quote sits against the job's budget range. */
export function quoteVsBudget(quote: number, min: number, max: number) {
  if (quote < min) return "below" as const;
  if (quote > max) return "above" as const;
  return "within" as const;
}

function actionsFor(status: ApplicationStatus, jobOpen: boolean): Action[] {
  if (!jobOpen) return [];
  if (status === "APPLIED") return ["SHORTLIST", "REJECT", "HIRE"];
  if (status === "SHORTLISTED") return ["REJECT", "HIRE"];
  return [];
}

function CreatorCell({ applicant }: { applicant: ApplicantView }) {
  const name = nameOf(applicant);
  const href = applicant.creator.username ? (`/c/${applicant.creator.username}` as Route) : null;
  return (
    <div className="flex min-w-0 items-center gap-3">
      <Avatar>
        <AvatarImage src={applicant.creator.avatarUrl ?? undefined} alt="" />
        <AvatarFallback>{initials(name || "?")}</AvatarFallback>
      </Avatar>
      <div className="min-w-0">
        <p className="flex items-center gap-1 text-[14px] font-semibold text-foreground">
          {href ? (
            <Link href={href} className="truncate hover:underline">
              {name}
            </Link>
          ) : (
            <span className="truncate">{name}</span>
          )}
          {applicant.creator.isVerified ? (
            <BadgeCheck className="size-3.5 shrink-0 text-primary" aria-label={copy.verified} />
          ) : null}
        </p>
        <p className="text-[12px] text-muted-foreground">
          {copy.applied(formatISTDate(applicant.createdAt))}
        </p>
      </div>
    </div>
  );
}

function Rating({ rating }: { rating: ApplicantView["creator"]["rating"] }) {
  if (!rating || rating.count === 0)
    return <span className="text-muted-foreground">{copy.newRating}</span>;
  return (
    <span className="inline-flex items-center gap-1 tabular-nums">
      <Star className="size-3.5 fill-current text-warning" aria-hidden="true" />
      {rating.average.toFixed(1)}
      <span className="text-muted-foreground">({rating.count})</span>
    </span>
  );
}

function Quote({ applicant, job }: { applicant: ApplicantView; job: BusinessJobDetail }) {
  const where = quoteVsBudget(applicant.quotePaise, job.budgetMinPaise, job.budgetMaxPaise);
  return (
    <span className="flex flex-col">
      <span className="font-semibold text-foreground tabular-nums">
        {formatINRCompact(applicant.quotePaise)}
      </span>
      <span
        className={cn(
          "text-[12px]",
          where === "above" ? "text-warning-soft-foreground" : "text-muted-foreground",
        )}
      >
        {copy.quoteVsBudget[where]}
      </span>
    </span>
  );
}

function RowActions({
  applicant,
  jobOpen,
  onAct,
  onMessage,
  messaging,
}: {
  applicant: ApplicantView;
  jobOpen: boolean;
  onAct: (a: ApplicantView, action: Action) => void;
  onMessage: (a: ApplicantView) => void;
  messaging: boolean;
}) {
  const name = nameOf(applicant);
  return (
    <div className="flex items-center gap-2">
      {actionsFor(applicant.status, jobOpen).map((action) => (
        <Button
          key={action}
          size="sm"
          variant={action === "HIRE" ? "primary" : "secondary"}
          aria-label={`${copy[action === "HIRE" ? "hire" : action === "REJECT" ? "reject" : "shortlist"]} ${name}`}
          onClick={() => onAct(applicant, action)}
        >
          {copy[action === "HIRE" ? "hire" : action === "REJECT" ? "reject" : "shortlist"]}
        </Button>
      ))}
      <Button
        size="icon-sm"
        variant="ghost"
        aria-label={`${copy.message} ${name}`}
        disabled={messaging}
        onClick={() => onMessage(applicant)}
      >
        <MessageSquare aria-hidden="true" />
      </Button>
    </div>
  );
}

function MessageToggle({ applicant }: { applicant: ApplicantView }) {
  const [open, setOpen] = useState(false);
  if (!applicant.message) return null;
  const id = `msg-${applicant.applicationId}`;
  return (
    <div>
      <button
        type="button"
        className="text-[12px] font-medium text-primary hover:underline"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((v) => !v)}
      >
        {open ? copy.hideMessage : copy.showMessage}
      </button>
      {open ? (
        <p
          id={id}
          className="mt-1.5 rounded-xl bg-muted p-3 text-[13px] whitespace-pre-line text-foreground"
        >
          {applicant.message}
        </p>
      ) : null}
    </div>
  );
}

/**
 * Applicants for one of my jobs: status filter, sort, a table on desktop and cards on mobile.
 * Shortlist / reject / hire each ask first; hiring makes a contract at the creator's quote.
 */
export function Applicants({ job }: { job: BusinessJobDetail }) {
  const router = useRouter();
  const [filter, setFilter] = useState<Filter>("all");
  const [sort, setSort] = useState<ApplicantSort>("newest");
  const applicants = useApplicants(job.id, {
    sort,
    status: filter === "all" ? undefined : filter,
  });
  const act = useActOnApplicant(job.id);
  const start = useStartConversation();
  const [pending, setPending] = useState<{ applicant: ApplicantView; action: Action } | null>(null);
  const jobOpen = job.status === "OPEN";
  const rows = applicants.data?.data ?? [];

  const confirm = () => {
    if (!pending) return;
    const { applicant, action } = pending;
    act.mutate(
      { applicationId: applicant.applicationId, action },
      {
        onSuccess: () => {
          setPending(null);
          toast.success(copy.done[action](nameOf(applicant)));
        },
        onError: (error) => toast.error(error instanceof ApiError ? error.message : copy.failed),
      },
    );
  };

  const message = (applicant: ApplicantView) =>
    start.mutate(
      { creatorId: applicant.creator.id, context: { jobId: job.id } },
      {
        onSuccess: (response) => router.push(`/business/messages?c=${response.data.id}` as Route),
        onError: (error) => toast.error(error instanceof ApiError ? error.message : copy.failed),
      },
    );

  const rowActions = (a: ApplicantView) => (
    <RowActions
      applicant={a}
      jobOpen={jobOpen}
      onAct={(applicant, action) => setPending({ applicant, action })}
      onMessage={message}
      messaging={start.isPending}
    />
  );

  return (
    <section aria-labelledby="applicants-heading" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="applicants-heading" className="text-[17px] font-semibold text-foreground">
          {copy.applicants}
        </h2>
        <Select value={sort} onValueChange={(v) => setSort(v as ApplicantSort)}>
          <SelectTrigger className="h-9 w-48" aria-label={copy.sortLabel}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {APPLICANT_SORTS.map((s) => (
              <SelectItem key={s} value={s}>
                {copy.sorts[s]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div
        className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1"
        role="group"
        aria-label={copy.status}
      >
        {FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            aria-pressed={filter === f}
            onClick={() => setFilter(f)}
            className={cn(
              "h-8 shrink-0 rounded-full border px-3.5 text-[13px] font-medium transition-colors",
              filter === f
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-foreground hover:bg-muted",
            )}
          >
            {copy.filters[f]}
          </button>
        ))}
      </div>

      {applicants.isLoading ? (
        <Skeleton className="h-40 w-full rounded-2xl" />
      ) : applicants.isError ? (
        <p className="text-[13px] text-destructive">{copy.failed}</p>
      ) : rows.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border p-6 text-center text-[14px] text-muted-foreground">
          {filter === "all" ? copy.noApplicants : copy.noApplicantsFiltered}
        </p>
      ) : (
        <>
          {/* Desktop: comparable columns. */}
          <div className="hidden overflow-hidden rounded-2xl border border-border bg-card md:block">
            <table className="w-full text-left text-[13px]">
              <thead className="border-b border-border bg-muted/50 text-[12px] text-muted-foreground">
                <tr>
                  <th scope="col" className="px-4 py-2.5 font-medium">
                    {copy.creator}
                  </th>
                  <th scope="col" className="px-3 py-2.5 font-medium">
                    {copy.followers}
                  </th>
                  <th scope="col" className="px-3 py-2.5 font-medium">
                    {copy.rating}
                  </th>
                  <th scope="col" className="px-3 py-2.5 font-medium">
                    {copy.quote}
                  </th>
                  <th scope="col" className="px-3 py-2.5 font-medium">
                    {copy.status}
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-right font-medium">
                    <span className="sr-only">{copy.actions}</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((a) => (
                  <tr
                    key={a.applicationId}
                    className="border-b border-border align-top last:border-0"
                  >
                    <td className="px-4 py-3">
                      <CreatorCell applicant={a} />
                      <div className="mt-2 pl-[52px]">
                        <MessageToggle applicant={a} />
                      </div>
                    </td>
                    <td className="px-3 py-3 tabular-nums">
                      {formatFollowers(a.creator.totalFollowers)}
                    </td>
                    <td className="px-3 py-3">
                      <Rating rating={a.creator.rating} />
                    </td>
                    <td className="px-3 py-3">
                      <Quote applicant={a} job={job} />
                    </td>
                    <td className="px-3 py-3">
                      <StatusBadge status={a.status} label={copy.applicationStatus[a.status]} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end">{rowActions(a)}</div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile: one card per applicant. */}
          <ul className="flex flex-col gap-3 md:hidden">
            {rows.map((a) => (
              <li
                key={a.applicationId}
                className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <CreatorCell applicant={a} />
                  <StatusBadge status={a.status} label={copy.applicationStatus[a.status]} />
                </div>
                <dl className="grid grid-cols-3 gap-2 text-[13px]">
                  <div>
                    <dt className="text-[12px] text-muted-foreground">{copy.followers}</dt>
                    <dd className="font-medium tabular-nums">
                      {formatFollowers(a.creator.totalFollowers)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[12px] text-muted-foreground">{copy.rating}</dt>
                    <dd className="font-medium">
                      <Rating rating={a.creator.rating} />
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[12px] text-muted-foreground">{copy.quote}</dt>
                    <dd>
                      <Quote applicant={a} job={job} />
                    </dd>
                  </div>
                </dl>
                <MessageToggle applicant={a} />
                {rowActions(a)}
              </li>
            ))}
          </ul>
        </>
      )}

      {pending ? (
        <Dialog open onOpenChange={(open) => !open && setPending(null)}>
          <DialogContent
            title={
              pending.action === "HIRE"
                ? copy.confirm.hireTitle(nameOf(pending.applicant))
                : pending.action === "REJECT"
                  ? copy.confirm.rejectTitle(nameOf(pending.applicant))
                  : copy.confirm.shortlistTitle(nameOf(pending.applicant))
            }
          >
            <p className="mt-2 text-[14px] text-text-secondary">
              {pending.action === "HIRE"
                ? copy.confirm.hireBody(formatINRCompact(pending.applicant.quotePaise))
                : pending.action === "REJECT"
                  ? copy.confirm.rejectBody
                  : copy.confirm.shortlistBody}
            </p>
            {pending.action === "HIRE" && job.stats.hired === job.creatorsNeeded - 1 ? (
              <p className="mt-2 text-[14px] text-text-secondary">{copy.confirm.hireLast}</p>
            ) : null}
            <div className="mt-5 flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setPending(null)}>
                {copy.confirm.cancel}
              </Button>
              <Button
                variant={pending.action === "REJECT" ? "destructive" : "primary"}
                loading={act.isPending}
                onClick={confirm}
              >
                {pending.action === "HIRE"
                  ? copy.hire
                  : pending.action === "REJECT"
                    ? copy.reject
                    : copy.shortlist}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      ) : null}
    </section>
  );
}
