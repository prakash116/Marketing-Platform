"use client";

import { JobStatus } from "@aurevia/shared";
import { Bookmark } from "lucide-react";
import Link from "next/link";

import { CreatorJobsTabs } from "@/components/creator-jobs/jobs-tabs";
import { SaveJobButton } from "@/components/creator-jobs/save-job-button";
import { PublicJobCardView } from "@/components/jobs-board/public-job-card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useSavedJobs } from "@/lib/api/public-jobs";

import { jobsPageCopy, savedJobsCopy as copy } from "../copy";

/** Jobs the creator bookmarked, newest save first. Closed jobs stay, marked as no longer open. */
export default function SavedJobsPage() {
  const saved = useSavedJobs();
  const items = saved.data?.pages.flatMap((page) => page.data) ?? [];

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-5">
      <h1 className="font-display text-[22px] leading-7 font-bold text-foreground">
        {jobsPageCopy.title}
      </h1>

      <CreatorJobsTabs value="saved" />

      {saved.isPending ? (
        <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3" aria-hidden="true">
          {Array.from({ length: 3 }, (_, i) => (
            <li key={i}>
              <Skeleton className="h-56 w-full rounded-2xl" />
            </li>
          ))}
        </ul>
      ) : saved.isError && items.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border px-6 py-14 text-center">
          <p className="text-[14px] text-destructive">{copy.error}</p>
          <Button variant="secondary" size="sm" onClick={() => void saved.refetch()}>
            {copy.retry}
          </Button>
        </div>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border px-6 py-14 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-primary-soft text-primary-soft-foreground">
            <Bookmark className="size-6" aria-hidden="true" />
          </span>
          <h2 className="font-display text-[18px] font-bold text-foreground">{copy.emptyTitle}</h2>
          <p className="max-w-sm text-[14px] text-text-secondary">{copy.emptyBody}</p>
          <Button asChild variant="secondary">
            <Link href="/creator/jobs">{copy.browse}</Link>
          </Button>
        </div>
      ) : (
        <>
          <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {items.map((job) => {
              const open = job.status === JobStatus.OPEN;
              return (
                <li key={job.id} className="flex flex-col gap-1.5">
                  <PublicJobCardView
                    job={job}
                    href={`/creator/jobs/${job.id}`}
                    className={open ? undefined : "opacity-70"}
                    action={<SaveJobButton jobId={job.id} title={job.title} saved />}
                  />
                  {open ? null : (
                    <p className="px-1 text-[12px] font-semibold text-muted-foreground">
                      {copy.closed}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
          {saved.hasNextPage ? (
            <Button
              variant="secondary"
              className="self-center"
              loading={saved.isFetchingNextPage}
              onClick={() => void saved.fetchNextPage()}
            >
              {copy.loadMore}
            </Button>
          ) : null}
        </>
      )}
    </div>
  );
}
