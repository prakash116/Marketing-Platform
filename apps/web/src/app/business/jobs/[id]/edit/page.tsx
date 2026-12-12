"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";

import { jobDetailCopy, jobWizardCopy } from "@/components/business-jobs/copy";
import { JobWizard } from "@/components/business-jobs/job-wizard";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useBusinessJob } from "@/lib/api/business";

/**
 * /business/jobs/[id]/edit — the wizard prefilled, opening on the review step. Only drafts
 * and open jobs with nobody hired can be edited (the API enforces the same rule).
 */
export default function EditJobPage() {
  const { id } = useParams<{ id: string }>();
  const job = useBusinessJob(id);

  if (job.isLoading) {
    return (
      <div className="mx-auto flex max-w-2xl flex-col gap-4" aria-label={jobDetailCopy.loading}>
        <Skeleton className="h-7 w-40" />
        <Skeleton className="h-80 rounded-2xl" />
      </div>
    );
  }

  const data = job.data;
  const editable =
    data && (data.status === "DRAFT" || data.status === "OPEN") && data.stats.hired === 0;
  if (!data || !editable) {
    return (
      <div className="mx-auto flex max-w-xl flex-col items-center gap-4 py-16 text-center">
        <p className="text-[15px] text-text-secondary">
          {data ? jobWizardCopy.notEditable : jobDetailCopy.notFound}
        </p>
        <Button variant="secondary" asChild>
          <Link href={data ? `/business/jobs/${id}` : "/business/jobs"}>
            <ArrowLeft aria-hidden="true" />
            {data ? jobWizardCopy.backToJob : jobDetailCopy.back}
          </Link>
        </Button>
      </div>
    );
  }

  // key: a fresh wizard per job, so state never leaks between two edits.
  return <JobWizard key={data.id} job={data} />;
}
