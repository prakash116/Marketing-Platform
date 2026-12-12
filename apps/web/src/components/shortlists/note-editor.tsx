"use client";

import { SHORTLIST_LIMITS } from "@aurevia/shared";
import { Check, Loader2, StickyNote } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { Textarea } from "@/components/ui/input";
import { useUpdateShortlistNote } from "@/lib/api/creator-search";

import { shortlistDetailCopy as copy } from "./copy";

/**
 * A private note on one shortlisted creator. Collapsed to an "Add note" link when empty;
 * saved when the field loses focus (only if it changed).
 */
export function NoteEditor({
  shortlistId,
  creatorId,
  creatorName,
  note,
}: {
  shortlistId: string;
  creatorId: string;
  creatorName: string;
  note: string | null;
}) {
  const [editing, setEditing] = useState(Boolean(note));
  const [draft, setDraft] = useState(note ?? "");
  const [savedNote, setSavedNote] = useState(note);
  const update = useUpdateShortlistNote();
  const field = useRef<HTMLTextAreaElement>(null);
  // Set by the "Add note" click so the field it reveals gets focus (and only then).
  const focusOnOpen = useRef(false);
  useEffect(() => {
    if (editing && focusOnOpen.current) {
      focusOnOpen.current = false;
      field.current?.focus();
    }
  }, [editing]);
  // Follow a refetch that brings a different note (another tab saved it).
  const [synced, setSynced] = useState(note);
  if (synced !== note) {
    setSynced(note);
    setSavedNote(note);
    setDraft(note ?? "");
  }

  if (!editing) {
    return (
      <button
        type="button"
        onClick={() => {
          focusOnOpen.current = true;
          setEditing(true);
        }}
        className="inline-flex items-center gap-1.5 self-start rounded-md text-[13px] font-medium text-primary outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
      >
        <StickyNote className="size-3.5" aria-hidden="true" />
        {copy.addNote}
      </button>
    );
  }

  const save = () => {
    const next = draft.trim() || null;
    if (next === (savedNote ?? null)) {
      if (!next) setEditing(false);
      return;
    }
    update.mutate(
      { shortlistId, creatorId, note: next },
      {
        onSuccess: () => {
          setSavedNote(next);
          if (!next) setEditing(false);
        },
        onError: () => toast.error(copy.failed),
      },
    );
  };

  return (
    <div className="flex flex-col gap-1">
      <Textarea
        rows={2}
        ref={field}
        value={draft}
        maxLength={SHORTLIST_LIMITS.noteMax}
        placeholder={copy.notePlaceholder}
        aria-label={copy.noteLabel(creatorName)}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={save}
        className="min-h-0 text-[13px]"
      />
      <p
        className="flex h-4 items-center gap-1 text-[11px] text-muted-foreground"
        aria-live="polite"
      >
        {update.isPending ? (
          <>
            <Loader2 className="size-3 animate-spin" aria-hidden="true" />
            {copy.noteSaving}
          </>
        ) : update.isSuccess && (draft.trim() || null) === savedNote ? (
          <>
            <Check className="size-3 text-success" aria-hidden="true" />
            {copy.noteSaved}
          </>
        ) : null}
      </p>
    </div>
  );
}
