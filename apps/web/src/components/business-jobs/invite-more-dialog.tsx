"use client";

import { Check, Loader2, Search } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { useBulkInvite } from "@/lib/api/business";
import { ApiError } from "@/lib/api/client";
import { useShortlist, useShortlists } from "@/lib/api/creator-search";
import { cn } from "@/lib/utils";

import { jobDetailCopy as copy } from "./copy";

/**
 * "Invite creators" on an open job: pick one of my shortlists and invite everyone on it in one
 * go (the API skips anyone who already applied or was invited), or jump to creator search.
 */
export function InviteMoreDialog({
  jobId,
  open,
  onOpenChange,
}: {
  jobId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const shortlists = useShortlists(undefined, open);
  const [selected, setSelected] = useState<string | null>(null);
  const detail = useShortlist(selected ?? "");
  const invite = useBulkInvite();
  const lists = shortlists.data ?? [];
  const creatorIds = detail.data?.items.map((i) => i.creator.id) ?? [];

  const close = (next: boolean) => {
    if (!next) setSelected(null);
    onOpenChange(next);
  };

  const send = () => {
    if (creatorIds.length === 0) return;
    invite.mutate(
      { jobId, creatorIds },
      {
        onSuccess: (response) => {
          const r = response.data;
          const skipped = r.alreadyApplied.length + r.alreadyInvited.length + r.notFound.length;
          toast.success(copy.inviteResult(r.invited.length, skipped));
          close(false);
        },
        onError: (error) => toast.error(error instanceof ApiError ? error.message : copy.failed),
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent title={copy.inviteTitle}>
        <p className="mt-1 text-[14px] text-text-secondary">{copy.inviteBody}</p>

        <h3 className="mt-4 mb-2 text-[13px] font-semibold text-foreground">
          {copy.fromShortlist}
        </h3>
        {shortlists.isLoading ? (
          <Loader2 className="size-5 animate-spin text-muted-foreground" aria-hidden="true" />
        ) : lists.length === 0 ? (
          <p className="text-[13px] text-muted-foreground">{copy.noShortlists}</p>
        ) : (
          <ul
            className="flex max-h-64 flex-col gap-1.5 overflow-y-auto"
            role="radiogroup"
            aria-label={copy.fromShortlist}
          >
            {lists.map((list) => {
              const active = selected === list.id;
              const empty = list.creatorCount === 0;
              return (
                <li key={list.id}>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={active}
                    disabled={empty}
                    onClick={() => setSelected(list.id)}
                    className={cn(
                      "flex w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left text-[14px] transition-colors disabled:opacity-50",
                      active
                        ? "border-primary bg-primary-soft"
                        : "border-border bg-card hover:bg-muted",
                    )}
                  >
                    <span className="min-w-0 truncate font-medium text-foreground">
                      {list.name}
                    </span>
                    <span className="flex shrink-0 items-center gap-2 text-[12px] text-muted-foreground">
                      {empty ? copy.emptyList : list.creatorCount}
                      {active ? <Check className="size-4 text-primary" aria-hidden="true" /> : null}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
          <Button variant="ghost" asChild>
            <Link href="/business/creators">
              <Search aria-hidden="true" />
              {copy.findCreators}
            </Link>
          </Button>
          <Button
            disabled={!selected || detail.isLoading || creatorIds.length === 0}
            loading={invite.isPending}
            onClick={send}
          >
            {selected
              ? copy.inviteList(
                  creatorIds.length || (lists.find((l) => l.id === selected)?.creatorCount ?? 0),
                )
              : copy.inviteMore}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
