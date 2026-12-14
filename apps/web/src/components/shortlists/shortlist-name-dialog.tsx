"use client";

import { SHORTLIST_LIMITS } from "@aurevia/shared";
import { Loader2 } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { FieldLabel, Input } from "@/components/ui/input";
import { ApiError } from "@/lib/api/client";

import { shortlistsCopy as copy } from "./copy";

/**
 * Create or rename a shortlist. `onSubmit` returns the mutation promise; an API error (e.g. a
 * duplicate name, 409) is shown inline and keeps the dialog open.
 */
export function ShortlistNameDialog({
  open,
  onOpenChange,
  mode,
  initialName = "",
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: "create" | "rename";
  initialName?: string;
  onSubmit: (name: string) => Promise<unknown>;
}) {
  const [name, setName] = useState(initialName);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const trimmed = name.trim();

  const submit = async () => {
    if (!trimmed || pending) return;
    setPending(true);
    setError(null);
    try {
      await onSubmit(trimmed);
      onOpenChange(false);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : copy.failed);
    } finally {
      setPending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title={mode === "create" ? copy.createTitle : copy.renameTitle}>
        <form
          className="mt-4 flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            void submit();
          }}
        >
          <div className="flex flex-col gap-1.5">
            <FieldLabel htmlFor="shortlist-name">{copy.nameLabel}</FieldLabel>
            <Input
              id="shortlist-name"
              value={name}
              maxLength={SHORTLIST_LIMITS.nameMax}
              placeholder={copy.namePlaceholder}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? "shortlist-name-error" : undefined}
              onChange={(event) => setName(event.target.value)}
            />
            {error ? (
              <p id="shortlist-name-error" role="alert" className="text-[13px] text-destructive">
                {error}
              </p>
            ) : null}
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>
              {copy.cancel}
            </Button>
            <Button
              type="submit"
              disabled={!trimmed || pending || (mode === "rename" && trimmed === initialName)}
            >
              {pending ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
              {mode === "create" ? copy.create : copy.save}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
