"use client";

import { Availability, type LookupsResponse } from "@aurevia/shared";
import { useId, useState, type ReactNode } from "react";

import { FieldLabel, Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  FOLLOWER_BUCKETS,
  followerBucketOf,
  type CreatorSearchFilters,
} from "@/lib/creator-search-params";
import { cn } from "@/lib/utils";

import { creatorSearchCopy as copy } from "./copy";

const ANY = "any";

const chipClass = (active: boolean) =>
  cn(
    "inline-flex h-9 items-center rounded-full border px-3 text-[13px] font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
    active
      ? "border-primary bg-primary-soft text-primary-soft-foreground"
      : "border-border bg-card text-text-secondary hover:bg-muted hover:text-foreground",
  );

function Group({ title, children }: { title: string; children: ReactNode }) {
  const headingId = useId();
  return (
    <div
      role="group"
      aria-labelledby={headingId}
      className="flex flex-col gap-3 border-t border-border pt-4 first:border-t-0 first:pt-0"
    >
      <h3 id={headingId} className="text-[13px] font-semibold text-foreground">
        {title}
      </h3>
      {children}
    </div>
  );
}

function LookupSelect({
  label,
  anyLabel,
  value,
  options,
  onChange,
}: {
  label: string;
  anyLabel: string;
  value: string | undefined;
  options: { id: string; name: string }[];
  onChange: (value: string | undefined) => void;
}) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Select value={value ?? ANY} onValueChange={(v) => onChange(v === ANY ? undefined : v)}>
        <SelectTrigger id={id}>
          <SelectValue placeholder={anyLabel} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ANY}>{anyLabel}</SelectItem>
          {options.map((option) => (
            <SelectItem key={option.id} value={option.id}>
              {option.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

/** A whole-rupee field that commits on blur or Enter (so typing doesn't refetch per key). */
function RupeeInput({
  value,
  label,
  placeholder,
  onCommit,
}: {
  value: number | undefined;
  label: string;
  placeholder: string;
  onCommit: (value: number | undefined) => void;
}) {
  const [draft, setDraft] = useState(value?.toString() ?? "");
  // Follow outside changes (chip removed, "Clear all", back/forward).
  const [synced, setSynced] = useState(value);
  if (synced !== value) {
    setSynced(value);
    setDraft(value?.toString() ?? "");
  }
  const commit = () => {
    const digits = draft.replace(/[^\d]/g, "");
    const next = digits ? Math.min(Number(digits), 10_000_000) : undefined;
    if (next !== value) onCommit(next);
    else setDraft(value?.toString() ?? "");
  };
  return (
    <Input
      inputMode="numeric"
      aria-label={label}
      placeholder={placeholder}
      value={draft}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={commit}
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          commit();
        }
      }}
    />
  );
}

/**
 * Every creator filter. Rendered in the desktop sidebar and inside the mobile sheet; each
 * change is applied immediately through `onChange` (the page writes it to the URL).
 */
export function CreatorFilterPanel({
  filters,
  lookups,
  onChange,
}: {
  filters: CreatorSearchFilters;
  lookups: LookupsResponse | undefined;
  onChange: (next: CreatorSearchFilters) => void;
}) {
  const set = <K extends keyof CreatorSearchFilters>(key: K, value: CreatorSearchFilters[K]) =>
    onChange({ ...filters, [key]: value });
  const bucket = followerBucketOf(filters);
  const verifiedId = useId();

  return (
    <div className="flex flex-col gap-4">
      <Group title={copy.basics}>
        <LookupSelect
          label={copy.city}
          anyLabel={copy.anyCity}
          value={filters.cityId}
          options={lookups?.cities ?? []}
          onChange={(v) => set("cityId", v)}
        />
        <LookupSelect
          label={copy.category}
          anyLabel={copy.anyCategory}
          value={filters.categoryId}
          options={lookups?.categories ?? []}
          onChange={(v) => set("categoryId", v)}
        />
        <LookupSelect
          label={copy.creatorType}
          anyLabel={copy.anyCreatorType}
          value={filters.creatorTypeId}
          options={lookups?.creatorTypes ?? []}
          onChange={(v) => set("creatorTypeId", v)}
        />
        <LookupSelect
          label={copy.platform}
          anyLabel={copy.anyPlatform}
          value={filters.platform}
          options={(lookups?.platforms ?? []).map((p) => ({ id: p.value, name: p.label }))}
          onChange={(v) => set("platform", v as CreatorSearchFilters["platform"])}
        />
      </Group>

      <Group title={copy.followers}>
        <div className="flex flex-wrap gap-2">
          {FOLLOWER_BUCKETS.map((b) => {
            const active = bucket === b.id;
            return (
              <button
                key={b.id}
                type="button"
                aria-pressed={active}
                title={copy.followerBucketNames[b.id]}
                className={chipClass(active)}
                onClick={() =>
                  onChange({
                    ...filters,
                    followersMin: active ? undefined : b.min,
                    followersMax: active ? undefined : b.max,
                  })
                }
              >
                {copy.followerBuckets[b.id]}
              </button>
            );
          })}
        </div>
      </Group>

      <Group title={copy.price}>
        <div className="grid grid-cols-2 gap-2">
          <RupeeInput
            value={filters.priceMin}
            label={copy.priceMinLabel}
            placeholder={copy.priceMin}
            onCommit={(v) => set("priceMin", v)}
          />
          <RupeeInput
            value={filters.priceMax}
            label={copy.priceMaxLabel}
            placeholder={copy.priceMax}
            onCommit={(v) => set("priceMax", v)}
          />
        </div>
      </Group>

      {lookups?.languages.length ? (
        <Group title={copy.languages}>
          <div className="flex flex-wrap gap-2">
            {lookups.languages.map((language) => {
              const active = filters.languages.includes(language.code);
              return (
                <button
                  key={language.code}
                  type="button"
                  aria-pressed={active}
                  className={chipClass(active)}
                  onClick={() =>
                    set(
                      "languages",
                      active
                        ? filters.languages.filter((l) => l !== language.code)
                        : [...filters.languages, language.code].slice(0, 8),
                    )
                  }
                >
                  {language.label}
                </button>
              );
            })}
          </div>
        </Group>
      ) : null}

      <Group title={copy.availability}>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            aria-pressed={!filters.availability}
            className={chipClass(!filters.availability)}
            onClick={() => set("availability", undefined)}
          >
            {copy.anyAvailability}
          </button>
          {Object.values(Availability).map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={filters.availability === value}
              className={chipClass(filters.availability === value)}
              onClick={() => set("availability", value)}
            >
              {copy.availabilityOptions[value]}
            </button>
          ))}
        </div>
      </Group>

      <div className="flex items-center gap-3 border-t border-border pt-4">
        <input
          id={verifiedId}
          type="checkbox"
          checked={filters.verifiedOnly}
          onChange={(event) => set("verifiedOnly", event.target.checked)}
          className="size-4 accent-primary"
        />
        <label htmlFor={verifiedId} className="text-[14px] font-medium text-foreground">
          {copy.verifiedOnly}
        </label>
      </div>
    </div>
  );
}
