"use client";

import { formatINR } from "@aurevia/shared";
import { Plus } from "lucide-react";
import Link from "next/link";

import { StatusBadge } from "@/components/jobs/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useBusinessJobs } from "@/lib/api/business";

import { businessJobsListCopy } from "../copy";

import type { Route } from "next";

export default function BusinessJobsPage() {
  const { data, isLoading } = useBusinessJobs();

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-5">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-[22px] leading-7 font-bold text-foreground">
          {businessJobsListCopy.title}
        </h1>
        <Button asChild>
          <Link href="/business/jobs/new">
            <Plus aria-hidden="true" />
            {businessJobsListCopy.postJob}
          </Link>
        </Button>
      </div>

      {isLoading ? (
        <div className="flex flex-col gap-2">
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={i} className="h-20 w-full" />
          ))}
        </div>
      ) : data && data.data.length > 0 ? (
        <div className="flex flex-col gap-2">
          {data.data.map((job) => (
            <Link key={job.id} href={`/business/jobs/${job.id}` as Route}>
              <Card className="transition-colors duration-150 hover:bg-muted">
                <CardContent className="flex items-center justify-between gap-3 p-4">
                  <div className="min-w-0">
                    <p className="truncate text-[14px] font-semibold text-foreground">
                      {job.title}
                    </p>
                    <p className="truncate text-[12px] text-muted-foreground">
                      {formatINR(job.budgetMinPaise)}–{formatINR(job.budgetMaxPaise)} ·{" "}
                      {businessJobsListCopy.applicants(job.applicantCount)}
                    </p>
                  </div>
                  <StatusBadge status={job.status} className="shrink-0" />
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      ) : (
        <p className="text-[13px] text-muted-foreground">{businessJobsListCopy.empty}</p>
      )}
    </div>
  );
}
