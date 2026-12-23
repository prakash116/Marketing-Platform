"use client";

import { POSTED_WITHIN, type Deliverable, type LookupsResponse } from "@aurevia/shared";
import { useId, useState, type ReactNode } from "react";

import { FieldLabel, Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { type JobBoardFilters } from "@/lib/job-board-params";
import { cn } from "@/lib/utils";

import { jobsBoardCopy } from "./copy";

const copy = jobsBoardCopy.filter;
const ANY = "any";

const chipClass = (active: boolean) =>
  cn(
    "inline-flex h-9 items-center rounded-full border px-3 text-[13px] font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
    active
      ? "border-transparent bg-linear-to-r from-accent-500 via-violet-500 to-coral-500 text-white shadow-sm"
      : "border-border bg-card text-text-secondary hover:border-accent-300 hover:text-foreground",
  );

function Group({ title, children }: { title: string; children: ReactNode }) {
  const headingId = useId();
  return (
    <div
      role="group"
      aria-labelledby={headingId}
      className="flex flex-col gap-3 border-t border-border pt-4 first:border-t-0 first:pt-0"
    >
      <h3
        id={headingId}
        className="text-[11px] font-bold tracking-[0.12em] text-muted-foreground uppercase"
      >
        {title}
      </h3>
      {children}
    </div>
  );
}

function OptionSelect({
  label,
  anyLabel,
  value,
  options,
  disabled,
  onChange,
}: {
  label: string;
  anyLabel: string;
  value: string | undefined;
  options: { value: string; label: string }[];
  disabled?: boolean;
  onChange: (value: string | undefined) => void;
}) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <FieldLabel htmlFor={id} className="sr-only">
        {label}
      </FieldLabel>
      <Select
        value={value ?? ANY}
        disabled={disabled}
        onValueChange={(v) => onChange(v === ANY ? undefined : v)}
      >
        <SelectTrigger id={id}>
          <SelectValue placeholder={anyLabel} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ANY}>{anyLabel}</SelectItem>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

/** Rupee input that commits on blur / Enter, so typing "5000" doesn't run four searches. */
function BudgetInput({
  label,
  value,
  onCommit,
}: {
  label: string;
  value: number | undefined;
  onCommit: (value: number | undefined) => void;
}) {
  const id = useId();
  const [draft, setDraft] = useState(value === undefined ? "" : String(value));
  // A cleared chip or "Clear all" changes the committed value: show it.
  const [shown, setShown] = useState(value);
  if (shown !== value) {
    setShown(value);
    setDraft(value === undefined ? "" : String(value));
  }
  const commit = () => {
    const digits = draft.replace(/[^\d]/g, "").slice(0, 9);
    const next = digits ? Number(digits) : undefined;
    if (next !== value) onCommit(next);
  };
  return (
    <div className="flex flex-1 flex-col gap-1.5">
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input
        id={id}
        inputMode="numeric"
        autoComplete="off"
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === "Enter") commit();
        }}
      />
    </div>
  );
}

/**
 * Filters for the jobs board. Every change is applied at once (the board's URL updates), in
 * the desktop sidebar and in the phone sheet alike.
 */
export function JobFilterPanel({
  filters,
  lookups,
  onChange,
}: {
  filters: JobBoardFilters;
  lookups: LookupsResponse | undefined;
  onChange: (patch: Partial<JobBoardFilters>) => void;
}) {
  const remoteId = useId();
  return (
    <div className="flex flex-col gap-4">
      <Group title={copy.location}>
        <OptionSelect
          label={copy.location}
          anyLabel={copy.anyCity}
          value={filters.cityId}
          disabled={filters.remote}
          options={(lookups?.cities ?? []).map((c) => ({ value: c.id, label: c.name }))}
          onChange={(cityId) => onChange({ cityId })}
        />
        <label htmlFor={remoteId} className="flex items-center gap-2 text-[14px] text-foreground">
          <input
            id={remoteId}
            type="checkbox"
            checked={filters.remote}
            onChange={(event) => onChange({ remote: event.target.checked, cityId: undefined })}
            className="size-4 rounded border-border accent-primary"
          />
          {copy.remoteOnly}
        </label>
      </Group>

      <Group title={copy.category}>
        <OptionSelect
          label={copy.category}
          anyLabel={copy.anyCategory}
          value={filters.categoryId}
          options={(lookups?.categories ?? []).map((c) => ({ value: c.id, label: c.name }))}
          onChange={(categoryId) => onChange({ categoryId })}
        />
      </Group>

      <Group title={copy.creatorType}>
        <OptionSelect
          label={copy.creatorType}
          anyLabel={copy.anyCreatorType}
          value={filters.creatorTypeId}
          options={(lookups?.creatorTypes ?? []).map((c) => ({ value: c.id, label: c.name }))}
          onChange={(creatorTypeId) => onChange({ creatorTypeId })}
        />
      </Group>

      <Group title={copy.deliverable}>
        <OptionSelect
          label={copy.deliverable}
          anyLabel={copy.anyDeliverable}
          value={filters.deliverable}
          options={(lookups?.deliverables ?? []).map((d) => ({ value: d.value, label: d.label }))}
          onChange={(deliverable) => onChange({ deliverable: deliverable as Deliverable })}
        />
      </Group>

      <Group title={copy.budget}>
        <div className="flex gap-3">
          <BudgetInput
            label={copy.budgetMin}
            value={filters.budgetMin}
            onCommit={(budgetMin) => onChange({ budgetMin })}
          />
          <BudgetInput
            label={copy.budgetMax}
            value={filters.budgetMax}
            onCommit={(budgetMax) => onChange({ budgetMax })}
          />
        </div>
      </Group>

      <Group title={copy.posted}>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            aria-pressed={!filters.postedWithin}
            className={chipClass(!filters.postedWithin)}
            onClick={() => onChange({ postedWithin: undefined })}
          >
            {copy.postedAny}
          </button>
          {POSTED_WITHIN.map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={filters.postedWithin === value}
              className={chipClass(filters.postedWithin === value)}
              onClick={() => onChange({ postedWithin: value })}
            >
              {copy.postedWithin[value]}
            </button>
          ))}
        </div>
      </Group>
    </div>
  );
}
