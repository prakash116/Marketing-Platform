"use client";

import {
  EXPERIENCE_TYPES,
  type ExperienceInput,
  type ExperienceType,
  type ExperienceView,
  PORTFOLIO_LIMITS,
} from "@aurevia/shared";
import { ChevronDown, ChevronUp, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";

import { experienceEditor } from "@/app/creator/portfolio/copy";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { FieldError, FieldLabel, Input, Textarea } from "@/components/ui/input";
import { useExperience, useExperienceMutations } from "@/lib/api/portfolio";

function errorText(error: unknown, fallback: string): string | null {
  if (!error) return null;
  return error instanceof Error ? error.message : fallback;
}

/** Experience list: add, edit, delete, reorder; "Present" roles keep no end date. */
export function ExperiencePanel({ onSaved }: { onSaved: () => void }) {
  const list = useExperience();
  const { add, update, remove, reorder } = useExperienceMutations();
  const [editing, setEditing] = useState<ExperienceView | "new" | null>(null);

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
        <CardTitle>{experienceEditor.title}</CardTitle>
        <Button
          size="sm"
          variant="secondary"
          disabled={rows.length >= PORTFOLIO_LIMITS.experiencesMax}
          onClick={() => setEditing("new")}
        >
          <Plus aria-hidden="true" /> {experienceEditor.add}
        </Button>
      </CardHeader>
      <CardContent>
        {rows.length === 0 ? (
          <p className="text-[13px] text-muted-foreground">{experienceEditor.empty}</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {rows.map((row, index) => (
              <li
                key={row.id}
                className="flex items-center gap-3 rounded-xl border border-border p-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14px] font-medium text-foreground">
                    {row.title} · {row.organisation}
                  </p>
                  <p className="text-[12px] text-muted-foreground">
                    {row.startDate.slice(0, 7)} —{" "}
                    {row.isCurrent ? experienceEditor.present : (row.endDate?.slice(0, 7) ?? "")}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label={experienceEditor.moveUp(row.title)}
                  disabled={index === 0}
                  onClick={() => move(index, index - 1)}
                  className="flex size-8 items-center justify-center rounded-md text-muted-foreground hover:text-foreground disabled:opacity-30"
                >
                  <ChevronUp className="size-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label={experienceEditor.moveDown(row.title)}
                  disabled={index === rows.length - 1}
                  onClick={() => move(index, index + 1)}
                  className="flex size-8 items-center justify-center rounded-md text-muted-foreground hover:text-foreground disabled:opacity-30"
                >
                  <ChevronDown className="size-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label={experienceEditor.edit(row.title)}
                  onClick={() => setEditing(row)}
                  className="flex size-8 items-center justify-center rounded-md text-muted-foreground hover:text-foreground"
                >
                  <Pencil className="size-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label={experienceEditor.remove(row.title)}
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
        <ExperienceDialog
          initial={editing === "new" ? null : editing}
          pending={add.isPending || update.isPending}
          error={errorText(add.error ?? update.error, experienceEditor.failed)}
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

function ExperienceDialog({
  initial,
  onClose,
  onSubmit,
  pending,
  error,
}: {
  initial: ExperienceView | null;
  onClose: () => void;
  onSubmit: (input: ExperienceInput) => void;
  pending: boolean;
  error: string | null;
}) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [organisation, setOrganisation] = useState(initial?.organisation ?? "");
  const [type, setType] = useState<ExperienceType>(initial?.type ?? "BRAND_COLLAB");
  const [startDate, setStartDate] = useState(initial?.startDate ?? "");
  const [endDate, setEndDate] = useState(initial?.endDate ?? "");
  const [isCurrent, setIsCurrent] = useState(initial?.isCurrent ?? false);
  const [location, setLocation] = useState(initial?.location ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent title={initial ? experienceEditor.editTitle : experienceEditor.addTitle}>
        <form
          className="mt-2 flex flex-col gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            onSubmit({
              title: title.trim(),
              organisation: organisation.trim(),
              type,
              startDate,
              endDate: isCurrent ? null : endDate || null,
              isCurrent,
              location: location.trim() || null,
              description: description.trim() || null,
            });
          }}
        >
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <FieldLabel htmlFor="ex-title">{experienceEditor.fieldTitle}</FieldLabel>
              <Input
                id="ex-title"
                required
                value={title}
                maxLength={80}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
            <div className="col-span-2">
              <FieldLabel htmlFor="ex-org">{experienceEditor.fieldOrganisation}</FieldLabel>
              <Input
                id="ex-org"
                required
                value={organisation}
                maxLength={80}
                onChange={(e) => setOrganisation(e.target.value)}
              />
            </div>
            <div>
              <FieldLabel htmlFor="ex-type">{experienceEditor.fieldType}</FieldLabel>
              <select
                id="ex-type"
                value={type}
                onChange={(e) => setType(e.target.value as ExperienceType)}
                className="h-10 w-full rounded-lg border border-input bg-card px-3 text-[14px] text-foreground"
              >
                {EXPERIENCE_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <FieldLabel htmlFor="ex-location">{experienceEditor.fieldLocation}</FieldLabel>
              <Input
                id="ex-location"
                value={location}
                maxLength={80}
                onChange={(e) => setLocation(e.target.value)}
              />
            </div>
            <div>
              <FieldLabel htmlFor="ex-start">{experienceEditor.fieldStart}</FieldLabel>
              <Input
                id="ex-start"
                required
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div>
              <FieldLabel htmlFor="ex-end">{experienceEditor.fieldEnd}</FieldLabel>
              <Input
                id="ex-end"
                type="date"
                value={endDate}
                disabled={isCurrent}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
          </div>
          <label className="flex items-center gap-2 text-[13px] font-medium text-foreground">
            <input
              type="checkbox"
              checked={isCurrent}
              onChange={(e) => setIsCurrent(e.target.checked)}
              className="size-4 accent-primary"
            />
            {experienceEditor.fieldCurrent}
          </label>
          <div>
            <FieldLabel htmlFor="ex-desc">{experienceEditor.fieldDescription}</FieldLabel>
            <Textarea
              id="ex-desc"
              rows={3}
              maxLength={500}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          {error ? <FieldError>{error}</FieldError> : null}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={onClose}>
              {experienceEditor.cancel}
            </Button>
            <Button type="submit" loading={pending}>
              {experienceEditor.save}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
