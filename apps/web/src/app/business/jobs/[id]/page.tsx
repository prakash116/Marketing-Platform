"use client";

import { deliverableLabel, formatINRCompact, formatISTDate, jobSlug } from "@aurevia/shared";
import { ArrowLeft, ExternalLink, UserPlus } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";

import { Applicants } from "@/components/business-jobs/applicants";
import { jobDetailCopy as copy, jobsListCopy } from "@/components/business-jobs/copy";
import { InviteMoreDialog } from "@/components/business-jobs/invite-more-dialog";
import { JobActionsMenu } from "@/components/business-jobs/job-actions-menu";
import { StatusBadge } from "@/components/jobs/status-badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useBusinessJob, useContractsForJob } from "@/lib/api/business";

import type { Route } from "next";

const BRIEF_PREVIEW = 360;

export default function BusinessJobDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data: job, isLoading, isError } = useBusinessJob(id);
  const { data: contracts } = useContractsForJob(id);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [briefOpen, setBriefOpen] = useState(false);

  const back = (
    <Link
      href="/business/jobs"
      className="inline-flex items-center gap-1.5 self-start text-[13px] font-medium text-muted-foreground hover:text-foreground"
    >
      <ArrowLeft className="size-4" aria-hidden="true" />
      {copy.back}
    </Link>
  );

  if (isLoading) {
    return (
      <div className="mx-auto flex max-w-5xl flex-col gap-5" aria-busy="true">
        {back}
        <span className="sr-only">{copy.loading}</span>
        <Skeleton className="h-9 w-2/3" />
        <Skeleton className="h-24 w-full rounded-2xl" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  if (isError || !job) {
    return (
      <div className="mx-auto flex max-w-5xl flex-col gap-5">
        {back}
        <p className="rounded-2xl border border-border bg-card p-6 text-[14px] text-muted-foreground">
          {copy.notFound}
        </p>
      </div>
    );
  }

  const longBrief = job.description.length > BRIEF_PREVIEW;
  const brief =
    longBrief && !briefOpen
      ? `${job.description.slice(0, BRIEF_PREVIEW).trimEnd()}…`
      : job.description;
  const references = job.referenceFiles.filter((f) => f.thumbUrl ?? f.url);

  const stats: [string, string | number][] = [
    [copy.stats.views, job.stats.views],
    [copy.stats.applications, job.stats.applications],
    [copy.stats.shortlisted, job.stats.shortlisted],
    [copy.stats.hired(job.creatorsNeeded), job.stats.hired],
  ];
  const facts: [string, string][] = [
    [
      copy.budget,
      `${formatINRCompact(job.budgetMinPaise)} – ${formatINRCompact(job.budgetMaxPaise)} ${copy.perCreator}`,
    ],
    [copy.applyBy, formatISTDate(job.applyBy)],
    [copy.deliverBy, formatISTDate(job.deliverBy)],
    [copy.location, job.city?.name ?? jobsListCopy.remote],
    [copy.creatorsNeeded, String(job.creatorsNeeded)],
  ];

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      {back}

      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-display text-[24px] leading-8 font-bold text-foreground">
              {job.title}
            </h1>
            <StatusBadge status={job.status} />
          </div>
          <p className="mt-1 text-[13px] text-muted-foreground">
            {job.deliverables.map((d) => deliverableLabel(d)).join(", ")}
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {job.status === "OPEN" ? (
            <Button asChild variant="secondary">
              <a href={`/jobs/${jobSlug(job.id, job.title)}`} target="_blank" rel="noreferrer">
                <ExternalLink aria-hidden="true" />
                {copy.viewPublic}
                <span className="sr-only">{copy.opensInNewTab}</span>
              </a>
            </Button>
          ) : null}
          {job.status === "OPEN" ? (
            <Button onClick={() => setInviteOpen(true)}>
              <UserPlus aria-hidden="true" />
              {copy.inviteMore}
            </Button>
          ) : null}
          <JobActionsMenu
            job={{ id: job.id, title: job.title, status: job.status, hired: job.stats.hired }}
            showView={false}
            trigger="button"
          />
        </div>
      </header>

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map(([label, value]) => (
          <div key={label} className="rounded-2xl border border-border bg-card p-4">
            <dt className="text-[12px] text-muted-foreground">{label}</dt>
            <dd className="mt-1 font-display text-[22px] leading-7 font-bold text-foreground tabular-nums">
              {value}
            </dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-4 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <dl className="grid grid-cols-2 content-start gap-3 rounded-2xl border border-border bg-card p-4 text-[13px]">
          {facts.map(([label, value]) => (
            <div key={label}>
              <dt className="text-[12px] text-muted-foreground">{label}</dt>
              <dd className="font-medium text-foreground">{value}</dd>
            </div>
          ))}
        </dl>
        <div className="flex flex-col gap-4">
          <section
            aria-labelledby="brief-heading"
            className="rounded-2xl border border-border bg-card p-4"
          >
            <h2 id="brief-heading" className="text-[14px] font-semibold text-foreground">
              {copy.brief}
            </h2>
            <p
              id="job-brief"
              className="mt-2 text-[13px] leading-5 whitespace-pre-line text-text-secondary"
            >
              {brief}
            </p>
            {longBrief ? (
              <button
                type="button"
                className="mt-2 text-[13px] font-medium text-primary hover:underline"
                aria-expanded={briefOpen}
                aria-controls="job-brief"
                onClick={() => setBriefOpen((v) => !v)}
              >
                {briefOpen ? copy.showLess : copy.showMore}
              </button>
            ) : null}
          </section>
          {references.length > 0 ? (
            <section
              aria-labelledby="refs-heading"
              className="rounded-2xl border border-border bg-card p-4"
            >
              <h2 id="refs-heading" className="text-[14px] font-semibold text-foreground">
                {copy.references}
              </h2>
              <ul className="mt-2 grid grid-cols-3 gap-2">
                {references.map((file, i) => (
                  <li key={file.id}>
                    <a href={file.url ?? file.thumbUrl ?? "#"} target="_blank" rel="noreferrer">
                      {/* eslint-disable-next-line @next/next/no-img-element -- signed storage URL */}
                      <img
                        src={file.thumbUrl ?? file.url ?? ""}
                        alt={copy.referenceAlt(i + 1)}
                        className="aspect-square w-full rounded-lg border border-border object-cover"
                      />
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      </div>

      <Applicants job={job} />

      {contracts && contracts.length > 0 ? (
        <section aria-labelledby="contracts-heading" className="flex flex-col gap-3">
          <h2 id="contracts-heading" className="text-[17px] font-semibold text-foreground">
            {copy.contracts}
          </h2>
          <ul className="flex flex-col gap-2">
            {contracts.map((contract) => (
              <li key={contract.id}>
                <Link
                  href={`/business/contracts/${contract.id}` as Route}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 transition-colors hover:bg-muted"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-[14px] font-semibold text-foreground">
                      {contract.creator.displayName ?? contract.creator.username}
                    </span>
                    <span className="text-[12px] text-muted-foreground tabular-nums">
                      {formatINRCompact(contract.agreedPaise)}
                    </span>
                  </span>
                  <span className="flex shrink-0 items-center gap-2">
                    <StatusBadge status={contract.status} />
                    <span className="sr-only">{copy.openContract}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <InviteMoreDialog jobId={job.id} open={inviteOpen} onOpenChange={setInviteOpen} />
    </div>
  );
}
