"use client";

import { PORTFOLIO_LIMITS, type TrainingInput, type TrainingView } from "@aurevia/shared";
import { ChevronDown, ChevronUp, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";

import { trainingEditor } from "@/app/creator/portfolio/copy";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { FieldError, FieldLabel, Input } from "@/components/ui/input";
import { useImageUpload } from "@/lib/api/media";
import { useTraining, useTrainingMutations } from "@/lib/api/portfolio";

function errorText(error: unknown, fallback: string): string | null {
  if (!error) return null;
  return error instanceof Error ? error.message : fallback;
}

/** Training & certifications: add, edit, delete, reorder; certificate image optional. */
export function TrainingPanel({ onSaved }: { onSaved: () => void }) {
  const list = useTraining();
  const { add, update, remove, reorder } = useTrainingMutations();
  const [editing, setEditing] = useState<TrainingView | "new" | null>(null);

  const rows = list.data ?? [];

  const move = (index: number, to: number) => {
    if (to < 0 || to >= rows.length) return;
    const ids = rows.map((r) => r.id);
    const [id] = ids.splice(index, 1);
    if (!id) return;
    ids.splice(to, 0, id);
    reorder.mutate({ ids }, { onSuccess: onSaved });
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>{trainingEditor.title}</CardTitle>
        <Button
          size="sm"
          variant="secondary"
          disabled={rows.length >= PORTFOLIO_LIMITS.trainingsMax}
          onClick={() => setEditing("new")}
        >
          <Plus aria-hidden="true" /> {trainingEditor.add}
        </Button>
      </CardHeader>
      <CardContent>
        {rows.length === 0 ? (
          <p className="text-[13px] text-muted-foreground">{trainingEditor.empty}</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {rows.map((row, index) => (
              <li
                key={row.id}
                className="flex items-center gap-3 rounded-xl border border-border p-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14px] font-medium text-foreground">{row.name}</p>
                  <p className="truncate text-[12px] text-muted-foreground">
                    {row.institute} · {row.year}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label={trainingEditor.moveUp(row.name)}
                  disabled={index === 0}
                  onClick={() => move(index, index - 1)}
                  className="flex size-8 items-center justify-center rounded-md text-muted-foreground hover:text-foreground disabled:opacity-30"
                >
                  <ChevronUp className="size-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label={trainingEditor.moveDown(row.name)}
                  disabled={index === rows.length - 1}
                  onClick={() => move(index, index + 1)}
                  className="flex size-8 items-center justify-center rounded-md text-muted-foreground hover:text-foreground disabled:opacity-30"
                >
                  <ChevronDown className="size-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label={trainingEditor.edit(row.name)}
                  onClick={() => setEditing(row)}
                  className="flex size-8 items-center justify-center rounded-md text-muted-foreground hover:text-foreground"
                >
                  <Pencil className="size-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label={trainingEditor.remove(row.name)}
                  onClick={() => remove.mutate(row.id, { onSuccess: onSaved })}
                  className="flex size-8 items-center justify-center rounded-md text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </CardContent>

      {editing ? (
        <TrainingDialog
          initial={editing === "new" ? null : editing}
          pending={add.isPending || update.isPending}
          error={errorText(add.error ?? update.error, trainingEditor.failed)}
          onClose={() => setEditing(null)}
          onSubmit={(input) => {
            const done = {
              onSuccess: () => {
                onSaved();
                setEditing(null);
              },
            };
            if (editing === "new") add.mutate(input, done);
            else update.mutate({ id: editing.id, ...input }, done);
          }}
        />
      ) : null}
    </Card>
  );
}

function TrainingDialog({
  initial,
  onClose,
  onSubmit,
  pending,
  error,
}: {
  initial: TrainingView | null;
  onClose: () => void;
  onSubmit: (input: TrainingInput) => void;
  pending: boolean;
  error: string | null;
}) {
  const upload = useImageUpload();
  const [name, setName] = useState(initial?.name ?? "");
  const [institute, setInstitute] = useState(initial?.institute ?? "");
  const [year, setYear] = useState(initial?.year.toString() ?? "");
  const [credentialUrl, setCredentialUrl] = useState(initial?.credentialUrl ?? "");
  const [certificateMediaId, setCertificateMediaId] = useState<string | null>(null);

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent title={initial ? trainingEditor.editTitle : trainingEditor.addTitle}>
        <form
          className="mt-2 flex flex-col gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            onSubmit({
              name: name.trim(),
              institute: institute.trim(),
              year: Number(year),
              credentialUrl: credentialUrl.trim() || null,
              // Keep the existing certificate unless a new one was uploaded.
              certificateMediaId: certificateMediaId ?? undefined,
            });
          }}
        >
          <div>
            <FieldLabel htmlFor="tr-name">{trainingEditor.fieldName}</FieldLabel>
            <Input
              id="tr-name"
              required
              value={name}
              maxLength={100}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel htmlFor="tr-institute">{trainingEditor.fieldInstitute}</FieldLabel>
              <Input
                id="tr-institute"
                required
                value={institute}
                maxLength={80}
                onChange={(e) => setInstitute(e.target.value)}
              />
            </div>
            <div>
              <FieldLabel htmlFor="tr-year">{trainingEditor.fieldYear}</FieldLabel>
              <Input
                id="tr-year"
                required
                type="number"
                min={PORTFOLIO_LIMITS.yearMin}
                max={new Date().getFullYear()}
                value={year}
                onChange={(e) => setYear(e.target.value)}
              />
            </div>
          </div>
          <div>
            <FieldLabel htmlFor="tr-credential">{trainingEditor.fieldCredential}</FieldLabel>
            <Input
              id="tr-credential"
              type="url"
              value={credentialUrl}
              placeholder="https://…"
              onChange={(e) => setCredentialUrl(e.target.value)}
            />
          </div>
          <div>
            <FieldLabel htmlFor="tr-cert">{trainingEditor.fieldCertificate}</FieldLabel>
            <Input
              id="tr-cert"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) {
                  upload.mutate(
                    { file, purpose: "CERTIFICATE" },
                    { onSuccess: (media) => setCertificateMediaId(media.id) },
                  );
                }
              }}
            />
            {certificateMediaId ? (
              <p className="mt-1 text-[12px] text-success">{trainingEditor.certificateReady}</p>
            ) : null}
            {upload.isError ? <FieldError>{trainingEditor.uploadFailed}</FieldError> : null}
          </div>
          {error ? <FieldError>{error}</FieldError> : null}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={onClose}>
              {trainingEditor.cancel}
            </Button>
            <Button type="submit" loading={pending || upload.isPending}>
              {trainingEditor.save}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
