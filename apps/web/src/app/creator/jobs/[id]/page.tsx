"use client";

import {
  applyToJobSchema,
  deliverableLabel,
  formatINR,
  type ApplyToJobInput,
} from "@aurevia/shared";
import { zodResolver } from "@hookform/resolvers/zod";
import { format } from "date-fns";
import { MapPin } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { jobsCopy } from "@/components/jobs/copy";
import { StatusBadge } from "@/components/jobs/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { FieldError, FieldLabel, Input, Textarea } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useApplyToJob, useJobDetail } from "@/lib/api/jobs";

import { jobDetailCopy } from "../copy";

import type { Route } from "next";

export default function JobDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data: job, isLoading } = useJobDetail(id);

  if (isLoading || !job) {
    return (
      <div className="mx-auto flex max-w-3xl flex-col gap-4">
        <Skeleton className="h-8 w-2/3" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  const canApply =
    !job.myApplication && job.status === "OPEN" && new Date(job.applyBy) > new Date();

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-5">
      <div>
        <p className="text-[13px] font-medium text-muted-foreground">
          {job.business.slug ? (
            <Link
              href={`/b/${job.business.slug}` as Route}
              className="rounded hover:text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              {job.business.businessName ?? jobsCopy.unknownBusiness}
            </Link>
          ) : (
            (job.business.businessName ?? jobsCopy.unknownBusiness)
          )}
        </p>
        <h1 className="font-display text-[22px] leading-7 font-bold text-foreground">
          {job.title}
        </h1>
      </div>

      <Card>
        <CardContent className="flex flex-col gap-4 p-5">
          <div className="flex flex-wrap items-center gap-2">
            {job.deliverables.map((d) => (
              <Badge key={d} variant="neutral">
                {deliverableLabel(d)}
              </Badge>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3 text-[13px] sm:grid-cols-4">
            <div>
              <p className="text-muted-foreground">{jobDetailCopy.budget}</p>
              <p className="font-semibold text-foreground">
                {formatINR(job.budgetMinPaise)}–{formatINR(job.budgetMaxPaise)}
              </p>
            </div>
            <div>
              <p className="text-muted-foreground">{jobDetailCopy.applyBy}</p>
              <p className="font-semibold text-foreground">
                {format(new Date(job.applyBy), "d MMM yyyy")}
              </p>
            </div>
            <div>
              <p className="text-muted-foreground">{jobDetailCopy.deliverBy}</p>
              <p className="font-semibold text-foreground">
                {format(new Date(job.deliverBy), "d MMM yyyy")}
              </p>
            </div>
            <div>
              <p className="text-muted-foreground">
                {job.city ? (
                  <span className="flex items-center gap-1">
                    <MapPin className="size-3.5" aria-hidden="true" />
                    {job.city.name}
                  </span>
                ) : (
                  jobsCopy.remote
                )}
              </p>
              <p className="font-semibold text-foreground">
                {jobDetailCopy.creatorsNeeded(job.creatorsNeeded)}
              </p>
            </div>
          </div>

          <div>
            <p className="mb-1 text-[13px] font-semibold text-foreground">
              {jobDetailCopy.aboutThisJob}
            </p>
            <p className="text-[14px] leading-6 whitespace-pre-line text-text-secondary">
              {job.description}
            </p>
          </div>
        </CardContent>
      </Card>

      {job.myApplication ? (
        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <p className="text-[14px] font-medium text-foreground">
              {jobDetailCopy.applicationStatus(job.myApplication.status)}
            </p>
            <StatusBadge status={job.myApplication.status} />
          </CardContent>
        </Card>
      ) : canApply ? (
        <ApplyForm jobId={job.id} />
      ) : (
        <Card>
          <CardContent className="p-5">
            <p className="text-[13px] text-muted-foreground">
              {jobDetailCopy.closedForApplications}
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function ApplyForm({ jobId }: { jobId: string }) {
  const apply = useApplyToJob(jobId);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(applyToJobSchema), mode: "onTouched" });

  const onSubmit = (values: ApplyToJobInput) => {
    apply.mutate(values, {
      onSuccess: () => {
        toast.success(jobDetailCopy.applySuccess);
      },
      onError: () => {
        toast.error(jobDetailCopy.applyError);
      },
    });
  };

  return (
    <Card>
      <CardContent className="p-5">
        <h2 className="mb-4 text-[15px] font-semibold text-foreground">
          {jobDetailCopy.applyTitle}
        </h2>
        <form noValidate onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
          <div>
            <FieldLabel htmlFor="message">{jobDetailCopy.messageLabel}</FieldLabel>
            <Textarea
              id="message"
              placeholder={jobDetailCopy.messagePlaceholder}
              aria-invalid={errors.message ? true : undefined}
              {...register("message")}
            />
            {errors.message ? <FieldError>{errors.message.message}</FieldError> : null}
          </div>
          <div>
            <FieldLabel htmlFor="quotePaise">{jobDetailCopy.quoteLabel}</FieldLabel>
            <Input
              id="quotePaise"
              type="number"
              inputMode="numeric"
              aria-invalid={errors.quotePaise ? true : undefined}
              {...register("quotePaise", {
                setValueAs: (v: string) => Math.round(Number(v) * 100),
              })}
            />
            {errors.quotePaise ? <FieldError>{errors.quotePaise.message}</FieldError> : null}
          </div>
          <Button type="submit" loading={apply.isPending} className="self-start">
            {jobDetailCopy.submit}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
