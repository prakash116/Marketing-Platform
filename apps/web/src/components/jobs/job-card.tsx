import { deliverableLabel, formatINR } from "@aurevia/shared";
import { MapPin } from "lucide-react";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

import { jobsCopy } from "./copy";

import type { JobListItem } from "@aurevia/shared";
import type { Route } from "next";

/** Used on the dashboard home ("Jobs for you") and the jobs list — one card, two places. */
export function JobCard({ job }: { job: JobListItem }) {
  return (
    <Card className="p-0">
      <Link
        href={`/creator/jobs/${job.id}` as Route}
        className="flex flex-col gap-2 p-4 transition-colors duration-150 hover:bg-muted"
      >
        <p className="text-[13px] font-medium text-muted-foreground">
          {job.business.businessName ?? jobsCopy.unknownBusiness}
        </p>
        <p className="line-clamp-2 text-[15px] font-semibold text-foreground">{job.title}</p>

        <div className="flex flex-wrap gap-1.5">
          {job.deliverables.slice(0, 3).map((deliverable) => (
            <Badge key={deliverable} variant="neutral">
              {deliverableLabel(deliverable)}
            </Badge>
          ))}
        </div>

        <div className="mt-1 flex items-center justify-between text-[13px]">
          <span className="font-semibold text-foreground">
            {formatINR(job.budgetMinPaise)}–{formatINR(job.budgetMaxPaise)}
          </span>
          {job.city ? (
            <span className="flex items-center gap-1 text-muted-foreground">
              <MapPin className="size-3.5" aria-hidden="true" />
              {job.city.name}
            </span>
          ) : (
            <span className="text-muted-foreground">{jobsCopy.remote}</span>
          )}
        </div>
      </Link>
    </Card>
  );
}
