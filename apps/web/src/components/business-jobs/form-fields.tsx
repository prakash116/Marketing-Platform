"use client";

import { FieldError, FieldLabel } from "@/components/ui/input";
import { cn } from "@/lib/utils";

import type { ReactNode } from "react";

/** Small form pieces shared by the job wizard and the send-offer form. */

export const chipClass = (active: boolean) =>
  cn(
    "inline-flex min-h-10 items-center justify-center rounded-lg border px-3 text-[13px] font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
    active
      ? "border-primary bg-primary-soft text-primary-soft-foreground"
      : "border-input bg-card text-text-secondary hover:bg-muted hover:text-foreground",
  );

export function Field({
  id,
  label,
  hint,
  error,
  children,
}: {
  id?: string;
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      {children}
      {error ? (
        <FieldError id={id ? `${id}-error` : undefined}>{error}</FieldError>
      ) : hint ? (
        <p className="text-[12px] text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  );
}

export function ChipGroup({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1 text-[13px] font-semibold text-foreground">{label}</legend>
      <div className="flex flex-wrap gap-2">{children}</div>
      {error ? (
        <FieldError>{error}</FieldError>
      ) : hint ? (
        <p className="text-[12px] text-muted-foreground">{hint}</p>
      ) : null}
    </fieldset>
  );
}

export function toggle<T>(list: T[], value: T, max = Infinity): T[] {
  return list.includes(value)
    ? list.filter((v) => v !== value)
    : list.length >= max
      ? list
      : [...list, value];
}
