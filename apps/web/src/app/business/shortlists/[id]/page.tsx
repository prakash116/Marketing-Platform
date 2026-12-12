"use client";

import { formatISTDate, JOB_BULK_INVITE_MAX } from "@aurevia/shared";
import {
  ArrowLeft,
  Bookmark,
  Briefcase,
  MoreHorizontal,
  Pencil,
  Search,
  Trash2,
  X,
} from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { CreatorActions } from "@/components/creator-search/creator-actions";
import { CreatorCard } from "@/components/creators/creator-card";
import { BulkInviteDialog } from "@/components/shortlists/bulk-invite-dialog";
import { shortlistDetailCopy as copy, shortlistsCopy } from "@/components/shortlists/copy";
import { NoteEditor } from "@/components/shortlists/note-editor";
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
  useDeleteShortlist,
  useRemoveFromShortlist,
  useRenameShortlist,
  useShortlist,
} from "@/lib/api/creator-search";

function displayName(creator: { displayName: string | null; username: string | null }) {
  return creator.displayName ?? creator.username ?? "";
}

/**
 * /business/shortlists/[id] — the creators on one list with private notes; select some (or
 * all) to invite them to a job in one go or remove them. Rename / delete the list.
 */
export default function ShortlistDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const shortlist = useShortlist(id);
  const removeItem = useRemoveFromShortlist();
  const rename = useRenameShortlist();
  const deleteList = useDeleteShortlist();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [dialog, setDialog] = useState<"invite" | "rename" | "delete" | null>(null);
  const [removing, setRemoving] = useState(false);

  const data = shortlist.data;
  const items = data?.items ?? [];
  // Drop selections for creators that left the list (removed here or elsewhere).
  const present = new Set(items.map((i) => i.creator.id));
  const chosen = [...selected].filter((cid) => present.has(cid));
  const allSelected = items.length > 0 && chosen.length === items.length;
  const tooMany = chosen.length > JOB_BULK_INVITE_MAX;

  const toggle = (creatorId: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(creatorId)) next.delete(creatorId);
      else next.add(creatorId);
      return next;
    });

  const removeOne = (creatorId: string, name: string) =>
    removeItem.mutate(
      { shortlistId: id, creatorId },
      {
        onSuccess: () => toast(copy.removed(name)),
        onError: () => toast.error(copy.failed),
      },
    );

  const removeSelected = async () => {
    setRemoving(true);
    const results = await Promise.allSettled(
      chosen.map((creatorId) => removeItem.mutateAsync({ shortlistId: id, creatorId })),
    );
    setRemoving(false);
    const ok = results.filter((r) => r.status === "fulfilled").length;
    if (ok) toast(copy.removedMany(ok));
    if (ok < results.length) toast.error(copy.failed);
    setSelected(new Set());
  };

  if (shortlist.isLoading) {
    return (
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-5" aria-label={copy.loading}>
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-8 w-64" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={i} className="h-56 rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="mx-auto flex w-full max-w-3xl flex-col items-center gap-4 py-16 text-center">
        <p className="text-[15px] text-text-secondary">{copy.notFound}</p>
        <Button variant="secondary" asChild>
          <Link href="/business/shortlists">
            <ArrowLeft aria-hidden="true" />
            {copy.back}
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-5">
      <Link
        href="/business/shortlists"
        className="inline-flex items-center gap-1.5 self-start text-[13px] font-medium text-text-secondary hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        {copy.back}
      </Link>

      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
            <Bookmark className="size-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h1 className="truncate font-display text-[24px] leading-8 font-bold text-foreground">
              {data.name}
            </h1>
            <p className="text-[13px] text-muted-foreground">
              {shortlistsCopy.creatorCount(items.length)}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" asChild>
            <Link href="/business/creators">
              <Search aria-hidden="true" />
              {copy.findCreators}
            </Link>
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="secondary"
                size="icon"
                aria-label={shortlistsCopy.listActions(data.name)}
              >
                <MoreHorizontal aria-hidden="true" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem onSelect={() => setDialog("rename")}>
                <Pencil aria-hidden="true" />
                {shortlistsCopy.rename}
              </DropdownMenuItem>
              <DropdownMenuItem variant="destructive" onSelect={() => setDialog("delete")}>
                <Trash2 aria-hidden="true" />
                {shortlistsCopy.delete}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      {items.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border bg-card px-6 py-14 text-center">
          <p className="text-[16px] font-semibold text-foreground">{copy.emptyTitle}</p>
          <p className="max-w-sm text-[14px] text-muted-foreground">{copy.emptyBody}</p>
          <Button asChild>
            <Link href="/business/creators">
              <Search aria-hidden="true" />
              {copy.findCreators}
            </Link>
          </Button>
        </div>
      ) : (
        <>
          <div
            className="sticky top-2 z-20 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border border-border bg-card/95 px-4 py-2.5 shadow-sm backdrop-blur"
            role="toolbar"
            aria-label={copy.selected(chosen.length)}
          >
            <label className="flex items-center gap-2 text-[14px] font-medium text-foreground">
              <input
                type="checkbox"
                className="size-4 accent-primary"
                checked={allSelected}
                ref={(el) => {
                  if (el) el.indeterminate = chosen.length > 0 && !allSelected;
                }}
                onChange={() =>
                  setSelected(allSelected ? new Set() : new Set(items.map((i) => i.creator.id)))
                }
              />
              {copy.selectAll}
            </label>
            {chosen.length ? (
              <>
                <span className="text-[13px] text-muted-foreground tabular-nums" aria-live="polite">
                  {copy.selected(chosen.length)}
                </span>
                <div className="ml-auto flex flex-wrap items-center gap-2">
                  <Button
                    size="sm"
                    disabled={tooMany}
                    title={tooMany ? copy.tooMany(JOB_BULK_INVITE_MAX) : undefined}
                    onClick={() => setDialog("invite")}
                  >
                    <Briefcase aria-hidden="true" />
                    {copy.inviteSelected}
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={removing}
                    onClick={() => void removeSelected()}
                  >
                    <Trash2 aria-hidden="true" />
                    {copy.removeSelected}
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setSelected(new Set())}>
                    <X aria-hidden="true" />
                    {copy.clearSelection}
                  </Button>
                </div>
                {tooMany ? (
                  <p className="basis-full text-[12px] text-warning-soft-foreground">
                    {copy.tooMany(JOB_BULK_INVITE_MAX)}
                  </p>
                ) : null}
              </>
            ) : null}
          </div>

          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {items.map(({ creator, note, addedAt }) => {
              const name = displayName(creator);
              const isSelected = selected.has(creator.id);
              return (
                <li key={creator.id} className="min-w-0">
                  <CreatorCard
                    creator={creator}
                    className={isSelected ? "h-full border-primary ring-1 ring-primary" : "h-full"}
                    corner={
                      <input
                        type="checkbox"
                        className="size-5 cursor-pointer accent-primary"
                        checked={isSelected}
                        onChange={() => toggle(creator.id)}
                        aria-label={copy.selectCreator(name)}
                      />
                    }
                    actions={
                      <>
                        <div className="flex basis-full flex-col gap-1.5 border-t border-border pt-3">
                          <p className="text-[11px] text-muted-foreground">
                            {copy.addedOn(formatISTDate(addedAt))}
                          </p>
                          <NoteEditor
                            shortlistId={id}
                            creatorId={creator.id}
                            creatorName={name}
                            note={note}
                          />
                        </div>
                        <CreatorActions
                          creator={creator}
                          menuItems={
                            <DropdownMenuItem
                              variant="destructive"
                              onSelect={() => removeOne(creator.id, name)}
                            >
                              <Trash2 aria-hidden="true" />
                              {copy.removeNamed(name)}
                            </DropdownMenuItem>
                          }
                        />
                      </>
                    }
                  />
                </li>
              );
            })}
          </ul>
        </>
      )}

      {dialog === "invite" ? (
        <BulkInviteDialog
          open
          creatorIds={chosen}
          onOpenChange={(open) => {
            if (!open) setDialog(null);
          }}
        />
      ) : null}
      {dialog === "rename" ? (
        <ShortlistNameDialog
          open
          mode="rename"
          initialName={data.name}
          onOpenChange={(open) => !open && setDialog(null)}
          onSubmit={async (name) => {
            await rename.mutateAsync({ id, name });
            toast.success(shortlistsCopy.renamed);
          }}
        />
      ) : null}
      {dialog === "delete" ? (
        <Dialog open onOpenChange={(open) => !open && setDialog(null)}>
          <DialogContent title={shortlistsCopy.deleteTitle(data.name)}>
            <p className="mt-2 text-[14px] text-text-secondary">
              {shortlistsCopy.deleteBody(items.length)}
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setDialog(null)}>
                {shortlistsCopy.cancel}
              </Button>
              <Button
                variant="destructive"
                disabled={deleteList.isPending}
                onClick={() =>
                  deleteList.mutate(id, {
                    onSuccess: () => {
                      toast(shortlistsCopy.deleted(data.name));
                      router.replace("/business/shortlists");
                    },
                    onError: (error) =>
                      toast.error(error instanceof ApiError ? error.message : copy.failed),
                  })
                }
              >
                {shortlistsCopy.delete}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      ) : null}
    </div>
  );
}
