"use client";

import { SHORTLIST_LIMITS } from "@aurevia/shared";
import { Bookmark, BookmarkCheck, Check, Loader2, Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ApiError } from "@/lib/api/client";
import {
  useAddToShortlist,
  useCreateShortlist,
  useRemoveFromShortlist,
  useShortlists,
} from "@/lib/api/creator-search";
import { cn } from "@/lib/utils";

import { creatorActionsCopy as copy } from "./copy";

function errorMessage(error: unknown): string {
  return error instanceof ApiError ? error.message : copy.failed;
}

/**
 * "Save" on a creator card: a popover listing my shortlists with a tick on the ones holding
 * this creator (toggle to add/remove), plus an inline "create a list and add" field.
 * Membership is only fetched once the popover opens.
 */
export function SaveToShortlist({
  creatorId,
  creatorName,
}: {
  creatorId: string;
  creatorName: string;
}) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const lists = useShortlists(creatorId, open);
  const add = useAddToShortlist();
  const remove = useRemoveFromShortlist();
  const create = useCreateShortlist();
  const saved = lists.data?.some((l) => l.hasCreator) ?? false;
  const busyId = add.isPending
    ? add.variables.shortlistId
    : remove.isPending
      ? remove.variables.shortlistId
      : null;

  const toggle = (shortlistId: string, listName: string, has: boolean) => {
    if (has) {
      remove.mutate(
        { shortlistId, creatorId },
        {
          onSuccess: () => toast(copy.removedFrom(listName)),
          onError: (error) => toast.error(errorMessage(error)),
        },
      );
    } else {
      add.mutate(
        { shortlistId, creatorId },
        {
          onSuccess: () => toast.success(copy.addedTo(listName)),
          onError: (error) => toast.error(errorMessage(error)),
        },
      );
    }
  };

  const createAndAdd = () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    create.mutate(
      { name: trimmed },
      {
        onSuccess: (response) => {
          setName("");
          add.mutate(
            { shortlistId: response.data.id, creatorId },
            {
              onSuccess: () => toast.success(copy.createdAndAdded(trimmed)),
              onError: (error) => toast.error(errorMessage(error)),
            },
          );
        },
        onError: (error) => toast.error(errorMessage(error)),
      },
    );
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="secondary"
          size="sm"
          aria-label={copy.saveTo(creatorName)}
          className={cn(saved && "border-primary-border text-primary")}
        >
          {saved ? <BookmarkCheck aria-hidden="true" /> : <Bookmark aria-hidden="true" />}
          {saved ? copy.saved : copy.save}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-72 p-2">
        <p className="px-2 pt-1 pb-2 text-[13px] font-semibold text-foreground">
          {copy.shortlistsTitle}
        </p>
        {lists.isLoading ? (
          <p className="flex items-center gap-2 px-2 py-3 text-[13px] text-muted-foreground">
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            {copy.loadingShortlists}
          </p>
        ) : lists.data?.length ? (
          <ul className="flex max-h-60 flex-col overflow-y-auto">
            {lists.data.map((list) => {
              const has = list.hasCreator ?? false;
              return (
                <li key={list.id}>
                  <button
                    type="button"
                    aria-pressed={has}
                    disabled={busyId === list.id}
                    onClick={() => toggle(list.id, list.name, has)}
                    className="flex h-10 w-full items-center gap-2.5 rounded-md px-2 text-left text-[14px] text-text-secondary outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
                  >
                    <span
                      className={cn(
                        "flex size-4 shrink-0 items-center justify-center rounded border",
                        has
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border-strong",
                      )}
                      aria-hidden="true"
                    >
                      {busyId === list.id ? (
                        <Loader2 className="size-3 animate-spin" />
                      ) : has ? (
                        <Check className="size-3" />
                      ) : null}
                    </span>
                    <span className="min-w-0 flex-1 truncate">{list.name}</span>
                    <span className="text-[12px] text-muted-foreground tabular-nums">
                      {list.creatorCount}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="px-2 py-2 text-[13px] text-muted-foreground">{copy.noShortlists}</p>
        )}

        <form
          className="mt-2 flex gap-2 border-t border-border px-1 pt-2"
          onSubmit={(event) => {
            event.preventDefault();
            createAndAdd();
          }}
        >
          <Input
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={SHORTLIST_LIMITS.nameMax}
            placeholder={copy.newListPlaceholder}
            aria-label={copy.newListLabel}
            className="h-9 text-[13px]"
          />
          <Button type="submit" size="sm" disabled={!name.trim() || create.isPending}>
            {create.isPending ? (
              <Loader2 className="animate-spin" aria-hidden="true" />
            ) : (
              <Plus aria-hidden="true" />
            )}
            {copy.create}
          </Button>
        </form>
        <Link
          href="/business/shortlists"
          className="mt-1 block rounded-md px-2 py-2 text-[13px] font-medium text-primary hover:underline"
        >
          {copy.manageShortlists}
        </Link>
      </PopoverContent>
    </Popover>
  );
}
