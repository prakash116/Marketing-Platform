"use client";

import { formatFollowers, formatINR } from "@aurevia/shared";
import { BadgeCheck } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { toast } from "sonner";

import { StatusBadge } from "@/components/jobs/status-badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useActOnApplicant,
  useApplicants,
  useBusinessJobs,
  useCloseJob,
  useContractsForJob,
} from "@/lib/api/business";
import { initials } from "@/lib/utils";

import { jobDetailCopy } from "../../copy";

import type { Route } from "next";

export default function BusinessJobDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data: jobs } = useBusinessJobs();
  const job = jobs?.data.find((j) => j.id === id);
  const { data: applicants, isLoading: applicantsLoading } = useApplicants(id);
  const { data: contracts } = useContractsForJob(id);
  const act = useActOnApplicant(id);
  const closeJob = useCloseJob();

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-[22px] leading-7 font-bold text-foreground">
            {job?.title ?? "…"}
          </h1>
          {job ? (
            <p className="text-[13px] text-muted-foreground">
              {formatINR(job.budgetMinPaise)}–{formatINR(job.budgetMaxPaise)}
            </p>
          ) : null}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {job ? <StatusBadge status={job.status} /> : null}
          {job && job.status === "OPEN" ? (
            <Button
              variant="secondary"
              size="sm"
              loading={closeJob.isPending}
              onClick={() => {
                if (!window.confirm(jobDetailCopy.closeConfirm)) return;
                closeJob.mutate(id, {
                  onSuccess: () => {
                    toast.success(jobDetailCopy.closeSuccess);
                  },
                  onError: () => {
                    toast.error(jobDetailCopy.closeError);
                  },
                });
              }}
            >
              {jobDetailCopy.close}
            </Button>
          ) : null}
        </div>
      </div>

      <div>
        <h2 className="mb-2 text-[15px] font-semibold text-foreground">
          {jobDetailCopy.applicants}
        </h2>
        {applicantsLoading ? (
          <Skeleton className="h-20 w-full" />
        ) : applicants && applicants.data.length > 0 ? (
          <div className="flex flex-col gap-2">
            {applicants.data.map((applicant) => (
              <Card key={applicant.applicationId}>
                <CardContent className="flex items-center justify-between gap-3 p-4">
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar>
                      <AvatarImage src={applicant.creator.avatarUrl ?? undefined} alt="" />
                      <AvatarFallback>
                        {initials(
                          applicant.creator.displayName ?? applicant.creator.username ?? "?",
                        )}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <p className="flex items-center gap-1 truncate text-[14px] font-semibold text-foreground">
                        {applicant.creator.displayName ?? applicant.creator.username}
                        {applicant.creator.isVerified ? (
                          <BadgeCheck
                            className="size-3.5 shrink-0 text-primary"
                            aria-hidden="true"
                          />
                        ) : null}
                      </p>
                      <p className="truncate text-[12px] text-muted-foreground">
                        {formatFollowers(applicant.creator.totalFollowers)} followers ·{" "}
                        {formatINR(applicant.quotePaise)}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <StatusBadge status={applicant.status} />
                    {applicant.status === "APPLIED" || applicant.status === "SHORTLISTED" ? (
                      <>
                        {applicant.status === "APPLIED" ? (
                          <Button
                            variant="secondary"
                            size="sm"
                            loading={act.isPending}
                            onClick={() => {
                              act.mutate(
                                { applicationId: applicant.applicationId, action: "SHORTLIST" },
                                {
                                  onSuccess: () => {
                                    toast.success(jobDetailCopy.actionSuccess);
                                  },
                                  onError: () => {
                                    toast.error(jobDetailCopy.actionError);
                                  },
                                },
                              );
                            }}
                          >
                            {jobDetailCopy.shortlist}
                          </Button>
                        ) : null}
                        <Button
                          variant="secondary"
                          size="sm"
                          loading={act.isPending}
                          onClick={() => {
                            act.mutate(
                              { applicationId: applicant.applicationId, action: "REJECT" },
                              {
                                onSuccess: () => {
                                  toast.success(jobDetailCopy.actionSuccess);
                                },
                                onError: () => {
                                  toast.error(jobDetailCopy.actionError);
                                },
                              },
                            );
                          }}
                        >
                          {jobDetailCopy.reject}
                        </Button>
                        <Button
                          size="sm"
                          loading={act.isPending}
                          onClick={() => {
                            act.mutate(
                              { applicationId: applicant.applicationId, action: "HIRE" },
                              {
                                onSuccess: () => {
                                  toast.success(jobDetailCopy.actionSuccess);
                                },
                                onError: () => {
                                  toast.error(jobDetailCopy.actionError);
                                },
                              },
                            );
                          }}
                        >
                          {jobDetailCopy.hire}
                        </Button>
                      </>
                    ) : null}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <p className="text-[13px] text-muted-foreground">{jobDetailCopy.noApplicants}</p>
        )}
      </div>

      <div>
        <h2 className="mb-2 text-[15px] font-semibold text-foreground">
          {jobDetailCopy.contracts}
        </h2>
        {contracts && contracts.length > 0 ? (
          <div className="flex flex-col gap-2">
            {contracts.map((contract) => (
              <Link key={contract.id} href={`/business/contracts/${contract.id}` as Route}>
                <Card className="transition-colors duration-150 hover:bg-muted">
                  <CardContent className="flex items-center justify-between gap-3 p-4">
                    <p className="truncate text-[14px] font-semibold text-foreground">
                      {contract.creator.displayName ?? contract.creator.username}
                    </p>
                    <StatusBadge status={contract.status} />
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        ) : (
          <p className="text-[13px] text-muted-foreground">{jobDetailCopy.noContracts}</p>
        )}
      </div>
    </div>
  );
}
