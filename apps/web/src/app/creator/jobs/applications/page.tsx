"use client";

import Link from "next/link";
import { toast } from "sonner";

import { StatusBadge } from "@/components/jobs/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useMyApplications, useWithdrawApplication } from "@/lib/api/jobs";

import { applicationsCopy, jobsPageCopy } from "../copy";

export default function MyApplicationsPage() {
  const { data, isLoading } = useMyApplications();
  const withdraw = useWithdrawApplication();

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-5">
      <h1 className="font-display text-[22px] leading-7 font-bold text-foreground">
        {applicationsCopy.title}
      </h1>

      <Tabs value="applications">
        <TabsList>
          <TabsTrigger value="browse" asChild>
            <Link href="/creator/jobs">{jobsPageCopy.tabBrowse}</Link>
          </TabsTrigger>
          <TabsTrigger value="applications" asChild>
            <Link href="/creator/jobs/applications">{jobsPageCopy.tabApplications}</Link>
          </TabsTrigger>
          <TabsTrigger value="invites" asChild>
            <Link href="/creator/jobs/invites">{jobsPageCopy.tabInvites}</Link>
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {isLoading ? (
        <div className="flex flex-col gap-2">
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={i} className="h-20 w-full" />
          ))}
        </div>
      ) : data && data.data.length > 0 ? (
        <div className="flex flex-col gap-2">
          {data.data.map((application) => (
            <Card key={application.id}>
              <CardContent className="flex items-center justify-between gap-3 p-4">
                <div className="min-w-0">
                  <p className="truncate text-[14px] font-semibold text-foreground">
                    {application.jobTitle}
                  </p>
                  <p className="truncate text-[12px] text-muted-foreground">
                    {application.message}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <StatusBadge status={application.status} />
                  {application.status === "APPLIED" ? (
                    <Button
                      variant="secondary"
                      size="sm"
                      loading={withdraw.isPending}
                      onClick={() => {
                        if (!window.confirm(applicationsCopy.withdrawConfirm)) return;
                        withdraw.mutate(application.id, {
                          onSuccess: () => {
                            toast.success(applicationsCopy.withdrawSuccess);
                          },
                          onError: () => {
                            toast.error(applicationsCopy.withdrawError);
                          },
                        });
                      }}
                    >
                      {applicationsCopy.withdraw}
                    </Button>
                  ) : null}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <p className="text-[13px] text-muted-foreground">{applicationsCopy.empty}</p>
      )}
    </div>
  );
}
