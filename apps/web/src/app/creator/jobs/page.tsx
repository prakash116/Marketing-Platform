"use client";

import { useSearchParams } from "next/navigation";

import { CreatorJobsTabs } from "@/components/creator-jobs/jobs-tabs";
import { SaveJobButton } from "@/components/creator-jobs/save-job-button";
import { JobBoard } from "@/components/jobs-board/job-board";
import { useSavedJobIds } from "@/lib/api/public-jobs";
import { parseJobBoardParams } from "@/lib/job-board-params";

import { jobsPageCopy } from "./copy";

/**
 * "Find jobs": the same board, card and filters as the public /jobs page, inside the dashboard.
 * Cards open the in-dashboard job page and carry a Save bookmark; new jobs get a "New" badge.
 */
export default function CreatorJobsPage() {
  const filters = parseJobBoardParams(useSearchParams());
  const savedIds = useSavedJobIds(true);

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-5">
      <h1 className="font-display text-[22px] leading-7 font-bold text-foreground">
        {jobsPageCopy.title}
      </h1>

      <CreatorJobsTabs value="browse" />

      <JobBoard
        filters={filters}
        showNew
        cardHref={(job) => `/creator/jobs/${job.id}`}
        cardAction={(job) => (
          <SaveJobButton jobId={job.id} title={job.title} saved={savedIds?.has(job.id) ?? false} />
        )}
      />
    </div>
  );
}
