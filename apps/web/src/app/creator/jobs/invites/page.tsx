"use client";

import Link from "next/link";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAcceptInvite, useDeclineInvite, useMyInvites } from "@/lib/api/jobs";

import { invitesCopy, jobsPageCopy } from "../copy";

export default function MyInvitesPage() {
  const { data, isLoading } = useMyInvites();
  const accept = useAcceptInvite();
  const decline = useDeclineInvite();

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-5">
      <h1 className="font-display text-[22px] leading-7 font-bold text-foreground">
        {invitesCopy.title}
      </h1>

      <Tabs value="invites">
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
          {data.data.map((invite) => (
            <Card key={invite.id}>
              <CardContent className="flex items-center justify-between gap-3 p-4">
                <div className="min-w-0">
                  <p className="truncate text-[14px] font-semibold text-foreground">
                    {invite.job.title}
                  </p>
                  <p className="truncate text-[12px] text-muted-foreground">
                    {invite.job.business.businessName}
                    {invite.message ? ` — ${invite.message}` : ""}
                  </p>
                </div>
                {invite.status === "PENDING" ? (
                  <div className="flex shrink-0 items-center gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      loading={decline.isPending}
                      onClick={() => {
                        decline.mutate(invite.id, {
                          onSuccess: () => {
                            toast.success(invitesCopy.declineSuccess);
                          },
                          onError: () => {
                            toast.error(invitesCopy.declineError);
                          },
                        });
                      }}
                    >
                      {invitesCopy.decline}
                    </Button>
                    <Button
                      size="sm"
                      loading={accept.isPending}
                      onClick={() => {
                        accept.mutate(invite.id, {
                          onSuccess: () => {
                            toast.success(invitesCopy.acceptSuccess);
                          },
                          onError: () => {
                            toast.error(invitesCopy.acceptError);
                          },
                        });
                      }}
                    >
                      {invitesCopy.accept}
                    </Button>
                  </div>
                ) : null}
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <p className="text-[13px] text-muted-foreground">{invitesCopy.empty}</p>
      )}
    </div>
  );
}
