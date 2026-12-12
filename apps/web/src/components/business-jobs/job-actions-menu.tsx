"use client";

import { Ban, Copy, Eye, Lock, MoreHorizontal, Pencil, Send } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useJobAction } from "@/lib/api/business";
import { ApiError } from "@/lib/api/client";

import { jobsListCopy as copy } from "./copy";

import type { JobStatus } from "@aurevia/shared";
import type { Route } from "next";

export interface JobActionsTarget {
  id: string;
  title: string;
  status: JobStatus;
  hired: number;
}

/** Which actions make sense for a job (mirrors the API's rules). */
export function jobActionsFor(job: JobActionsTarget) {
  const live = job.status === "DRAFT" || job.status === "OPEN";
  return {
    edit: live && job.hired === 0,
    publish: job.status === "DRAFT",
    close: job.status === "OPEN" || job.status === "IN_PROGRESS",
    cancel: live && job.hired === 0,
  };
}

/**
 * The "…" menu for one of my jobs: view, edit, publish, duplicate, close, cancel. Close and
 * cancel ask first; duplicate opens the new draft in the editor.
 */
export function JobActionsMenu({
  job,
  showView = true,
  trigger = "icon",
}: {
  job: JobActionsTarget;
  showView?: boolean;
  trigger?: "icon" | "button";
}) {
  const router = useRouter();
  const action = useJobAction();
  const [confirm, setConfirm] = useState<"close" | "cancel" | null>(null);
  const can = jobActionsFor(job);

  const run = (kind: "publish" | "duplicate" | "close" | "cancel") =>
    action.mutate(
      { id: job.id, action: kind },
      {
        onSuccess: (response) => {
          setConfirm(null);
          if (kind === "duplicate" && response.data) {
            toast.success(copy.duplicated);
            router.push(`/business/jobs/${response.data.id}/edit` as Route);
            return;
          }
          toast.success(
            kind === "publish"
              ? copy.publishedToast
              : kind === "close"
                ? copy.closedToast
                : copy.cancelledToast,
          );
        },
        onError: (error) => toast.error(error instanceof ApiError ? error.message : copy.failed),
      },
    );

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          {trigger === "icon" ? (
            <Button variant="ghost" size="icon-sm" aria-label={copy.actions(job.title)}>
              <MoreHorizontal aria-hidden="true" />
            </Button>
          ) : (
            <Button variant="secondary" size="icon" aria-label={copy.actions(job.title)}>
              <MoreHorizontal aria-hidden="true" />
            </Button>
          )}
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          {showView ? (
            <DropdownMenuItem asChild>
              <Link href={`/business/jobs/${job.id}` as Route}>
                <Eye aria-hidden="true" />
                {copy.view}
              </Link>
            </DropdownMenuItem>
          ) : null}
          {can.edit ? (
            <DropdownMenuItem asChild>
              <Link href={`/business/jobs/${job.id}/edit` as Route}>
                <Pencil aria-hidden="true" />
                {copy.edit}
              </Link>
            </DropdownMenuItem>
          ) : null}
          {can.publish ? (
            <DropdownMenuItem disabled={action.isPending} onSelect={() => run("publish")}>
              <Send aria-hidden="true" />
              {copy.publish}
            </DropdownMenuItem>
          ) : null}
          <DropdownMenuItem disabled={action.isPending} onSelect={() => run("duplicate")}>
            <Copy aria-hidden="true" />
            {copy.duplicate}
          </DropdownMenuItem>
          {can.close || can.cancel ? <DropdownMenuSeparator /> : null}
          {can.close ? (
            <DropdownMenuItem onSelect={() => setConfirm("close")}>
              <Lock aria-hidden="true" />
              {copy.close}
            </DropdownMenuItem>
          ) : null}
          {can.cancel ? (
            <DropdownMenuItem variant="destructive" onSelect={() => setConfirm("cancel")}>
              <Ban aria-hidden="true" />
              {copy.cancel}
            </DropdownMenuItem>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>

      {confirm ? (
        <Dialog open onOpenChange={(open) => !open && setConfirm(null)}>
          <DialogContent
            title={confirm === "close" ? copy.confirm.closeTitle : copy.confirm.cancelTitle}
          >
            <p className="mt-2 text-[14px] text-text-secondary">
              {confirm === "close" ? copy.confirm.closeBody : copy.confirm.cancelBody}
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setConfirm(null)}>
                {copy.confirm.keep}
              </Button>
              <Button
                variant={confirm === "cancel" ? "destructive" : "primary"}
                disabled={action.isPending}
                onClick={() => run(confirm)}
              >
                {confirm === "close" ? copy.close : copy.cancel}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      ) : null}
    </>
  );
}
