"use client";

import {
  BUSINESS_JOB_TABS,
  deliverableLabel,
  formatINR,
  formatISTDate,
  type BusinessJobListItem,
  type BusinessJobTab,
} from "@aurevia/shared";
import { Briefcase, MapPin, Plus } from "lucide-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

import { jobsListCopy as copy } from "@/components/business-jobs/copy";
import { JobActionsMenu } from "@/components/business-jobs/job-actions-menu";
import { StatusBadge } from "@/components/jobs/status-badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useBusinessJobCounts, useBusinessJobsTab } from "@/lib/api/business";
import { cn } from "@/lib/utils";

import type { Route } from "next";

function JobRow({ job }: { job: BusinessJobListItem }) {
  return (
    <li className="relative flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 transition duration-200 hover:border-primary-border hover:shadow-md sm:flex-row sm:items-center sm:gap-5 sm:p-5">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/business/jobs/${job.id}` as Route}
            className="min-w-0 truncate text-[15px] font-semibold text-foreground outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:after:ring-2 focus-visible:after:ring-ring"
          >
            {job.title}
          </Link>
          <StatusBadge status={job.status} />
        </div>
        <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[13px] text-muted-foreground">
          <span className="font-medium text-foreground tabular-nums">
            {formatINR(job.budgetMinPaise)} – {formatINR(job.budgetMaxPaise)}
          </span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1">
            <MapPin className="size-3.5" aria-hidden="true" />
            {job.city?.name ?? copy.remote}
          </span>
          <span aria-hidden="true">·</span>
          <span className="truncate">
            {job.deliverables.map((d) => deliverableLabel(d)).join(", ")}
          </span>
        </p>
        <p className="mt-1 text-[12px] text-muted-foreground">
          {job.status === "OPEN"
            ? copy.appliesBy(formatISTDate(job.applyBy))
            : copy.closedOn(formatISTDate(job.createdAt))}
        </p>
      </div>
      <dl className="grid shrink-0 grid-cols-4 gap-3 text-center sm:w-80">
        {(
          [
            ["views", job.stats.views],
            ["applicants", job.stats.applications],
            ["shortlisted", job.stats.shortlisted],
            ["hired", job.stats.hired],
          ] as const
        ).map(([key, value]) => (
          <div key={key} className="flex flex-col items-center">
            <dt className="order-2 text-[11px] text-muted-foreground">{copy.statShort[key]}</dt>
            <dd className="order-1 text-[17px] font-semibold text-foreground tabular-nums">
              {value}
            </dd>
          </div>
        ))}
      </dl>
      <div className="absolute top-3 right-3 z-10 sm:static">
        <JobActionsMenu
          job={{ id: job.id, title: job.title, status: job.status, hired: job.stats.hired }}
        />
      </div>
    </li>
  );
}

/** /business/jobs — tabs (Open · Drafts · Closed) with counts; the tab lives in the URL. */
export default function BusinessJobsPage() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const raw = searchParams.get("tab");
  const tab: BusinessJobTab = (BUSINESS_JOB_TABS as readonly string[]).includes(raw ?? "")
    ? (raw as BusinessJobTab)
    : "open";
  const counts = useBusinessJobCounts();
  const jobs = useBusinessJobsTab(tab);

  const selectTab = (next: BusinessJobTab) =>
    window.history.replaceState(null, "", next === "open" ? pathname : `${pathname}?tab=${next}`);

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="font-display text-[24px] leading-8 font-bold text-foreground">
            {copy.title}
          </h1>
          <p className="text-[14px] text-muted-foreground">{copy.subtitle}</p>
        </div>
        <Button asChild>
          <Link href="/business/jobs/new">
            <Plus aria-hidden="true" />
            {copy.postJob}
          </Link>
        </Button>
      </header>

      <div role="tablist" aria-label={copy.title} className="flex gap-1 border-b border-border">
        {BUSINESS_JOB_TABS.map((t) => {
          const active = t === tab;
          const n = counts.data?.[t];
          return (
            <button
              key={t}
              type="button"
              role="tab"
              id={`jobs-tab-${t}`}
              aria-selected={active}
              aria-controls="jobs-panel"
              aria-label={copy.tabCount(copy.tabs[t], n)}
              onClick={() => selectTab(t)}
              className={cn(
                "-mb-px inline-flex h-11 items-center gap-2 border-b-2 px-3 text-[14px] font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring",
                active
                  ? "border-primary text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              {copy.tabs[t]}
              {n !== undefined ? (
                <span
                  className={cn(
                    "min-w-6 rounded-full px-1.5 py-0.5 text-center text-[12px] tabular-nums",
                    active ? "bg-primary-soft text-primary-soft-foreground" : "bg-muted",
                  )}
                >
                  {n}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      <div id="jobs-panel" role="tabpanel" aria-labelledby={`jobs-tab-${tab}`}>
        {jobs.isLoading ? (
          <ul className="flex flex-col gap-3">
            {Array.from({ length: 3 }, (_, i) => (
              <li key={i}>
                <Skeleton className="h-28 rounded-2xl" />
              </li>
            ))}
          </ul>
        ) : jobs.isError ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-card px-6 py-12 text-center">
            <p className="text-[14px] text-text-secondary">{copy.error}</p>
            <Button variant="secondary" onClick={() => void jobs.refetch()}>
              {copy.retry}
            </Button>
          </div>
        ) : jobs.data?.length ? (
          <ul className="flex flex-col gap-3">
            {jobs.data.map((job) => (
              <JobRow key={job.id} job={job} />
            ))}
          </ul>
        ) : (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border bg-card px-6 py-14 text-center">
            <span className="flex size-12 items-center justify-center rounded-full bg-primary-soft text-primary">
              <Briefcase className="size-6" aria-hidden="true" />
            </span>
            <p className="max-w-md text-[14px] text-text-secondary">{copy.empty[tab]}</p>
            {tab !== "closed" ? (
              <Button asChild>
                <Link href="/business/jobs/new">
                  <Plus aria-hidden="true" />
                  {copy.postJob}
                </Link>
              </Button>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}
