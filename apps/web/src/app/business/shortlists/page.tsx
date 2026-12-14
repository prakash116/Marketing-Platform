"use client";

import { formatISTDate, SHORTLIST_LIMITS, type ShortlistSummary } from "@aurevia/shared";
import { Bookmark, MoreHorizontal, Pencil, Plus, Search, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";

import { shortlistsCopy as copy } from "@/components/shortlists/copy";
import { ShortlistNameDialog } from "@/components/shortlists/shortlist-name-dialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError } from "@/lib/api/client";
import {
  useCreateShortlist,
  useDeleteShortlist,
  useRenameShortlist,
  useShortlists,
} from "@/lib/api/creator-search";

import type { Route } from "next";

type Dialogs =
  | { kind: "create" }
  | { kind: "rename"; list: ShortlistSummary }
  | { kind: "delete"; list: ShortlistSummary }
  | null;

/** /business/shortlists — every list with its size; create, rename, delete. */
export default function ShortlistsPage() {
  const lists = useShortlists();
  const create = useCreateShortlist();
  const rename = useRenameShortlist();
  const remove = useDeleteShortlist();
  const [dialog, setDialog] = useState<Dialogs>(null);
  const data = lists.data ?? [];
  const atLimit = data.length >= SHORTLIST_LIMITS.lists;

  const confirmDelete = (list: ShortlistSummary) =>
    remove.mutate(list.id, {
      onSuccess: () => {
        toast(copy.deleted(list.name));
        setDialog(null);
      },
      onError: (error) => toast.error(error instanceof ApiError ? error.message : copy.failed),
    });

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="font-display text-[24px] leading-8 font-bold text-foreground">
            {copy.title}
          </h1>
          <p className="text-[14px] text-muted-foreground">{copy.subtitle}</p>
        </div>
        <div className="flex items-center gap-3">
          {data.length ? (
            <span className="text-[12px] text-muted-foreground tabular-nums">
              {copy.limitNote(data.length, SHORTLIST_LIMITS.lists)}
            </span>
          ) : null}
          <Button onClick={() => setDialog({ kind: "create" })} disabled={atLimit}>
            <Plus aria-hidden="true" />
            {copy.newList}
          </Button>
        </div>
      </header>

      {lists.isLoading ? (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-label={copy.loading}>
          {Array.from({ length: 3 }, (_, i) => (
            <li key={i} className="rounded-2xl border border-border bg-card p-5">
              <Skeleton className="h-5 w-1/2" />
              <Skeleton className="mt-3 h-4 w-1/3" />
            </li>
          ))}
        </ul>
      ) : lists.isError ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-card px-6 py-12 text-center">
          <p className="text-[14px] text-text-secondary">{copy.error}</p>
          <Button variant="secondary" onClick={() => void lists.refetch()}>
            {copy.retry}
          </Button>
        </div>
      ) : data.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border bg-card px-6 py-14 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-primary-soft text-primary">
            <Bookmark className="size-6" aria-hidden="true" />
          </span>
          <p className="text-[16px] font-semibold text-foreground">{copy.emptyTitle}</p>
          <p className="max-w-md text-[14px] text-muted-foreground">{copy.emptyBody}</p>
          <div className="flex flex-wrap justify-center gap-2">
            <Button asChild>
              <Link href="/business/creators">
                <Search aria-hidden="true" />
                {copy.findCreators}
              </Link>
            </Button>
            <Button variant="secondary" onClick={() => setDialog({ kind: "create" })}>
              <Plus aria-hidden="true" />
              {copy.newList}
            </Button>
          </div>
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((list) => (
            <li
              key={list.id}
              className="group relative flex items-start gap-3 rounded-2xl border border-border bg-card p-5 transition duration-200 hover:border-primary-border hover:shadow-md"
            >
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                <Bookmark className="size-5" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <Link
                  href={`/business/shortlists/${list.id}` as Route}
                  className="block truncate text-[15px] font-semibold text-foreground outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:after:ring-2 focus-visible:after:ring-ring"
                >
                  {list.name}
                </Link>
                <p className="mt-0.5 text-[13px] text-muted-foreground">
                  {copy.creatorCount(list.creatorCount)}
                </p>
                <p className="mt-2 text-[12px] text-muted-foreground">
                  {copy.updated(formatISTDate(list.updatedAt))}
                </p>
              </div>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={copy.listActions(list.name)}
                    className="relative z-10"
                  >
                    <MoreHorizontal aria-hidden="true" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  <DropdownMenuItem onSelect={() => setDialog({ kind: "rename", list })}>
                    <Pencil aria-hidden="true" />
                    {copy.rename}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    variant="destructive"
                    onSelect={() => setDialog({ kind: "delete", list })}
                  >
                    <Trash2 aria-hidden="true" />
                    {copy.delete}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </li>
          ))}
        </ul>
      )}

      {dialog?.kind === "create" ? (
        <ShortlistNameDialog
          open
          mode="create"
          onOpenChange={(open) => !open && setDialog(null)}
          onSubmit={async (name) => {
            await create.mutateAsync({ name });
            toast.success(copy.created(name));
          }}
        />
      ) : null}
      {dialog?.kind === "rename" ? (
        <ShortlistNameDialog
          open
          mode="rename"
          initialName={dialog.list.name}
          onOpenChange={(open) => !open && setDialog(null)}
          onSubmit={async (name) => {
            await rename.mutateAsync({ id: dialog.list.id, name });
            toast.success(copy.renamed);
          }}
        />
      ) : null}
      {dialog?.kind === "delete" ? (
        <Dialog open onOpenChange={(open) => !open && setDialog(null)}>
          <DialogContent title={copy.deleteTitle(dialog.list.name)}>
            <p className="mt-2 text-[14px] text-text-secondary">
              {copy.deleteBody(dialog.list.creatorCount)}
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setDialog(null)}>
                {copy.cancel}
              </Button>
              <Button
                variant="destructive"
                disabled={remove.isPending}
                onClick={() => confirmDelete(dialog.list)}
              >
                {copy.delete}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      ) : null}
    </div>
  );
}
