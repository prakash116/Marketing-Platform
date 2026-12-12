"use client";

import { BUSINESS_LIMITS, businessSlugSchema } from "@aurevia/shared";
import { Check, Loader2, X } from "lucide-react";
import { useEffect, useState } from "react";

import { FieldError, FieldLabel, Input } from "@/components/ui/input";
import { useBusinessSlugAvailability } from "@/lib/api/business-profile";
import { cn } from "@/lib/utils";

import { businessOnboardingCopy as copy } from "./copy";

export interface SlugCheck {
  valid: boolean;
  /** The debounced value caught up and no request is in flight. */
  settled: boolean;
  available: boolean;
  taken: boolean;
  checking: boolean;
}

/** Debounced live availability for a public-profile slug; the owner's current slug counts. */
export function useSlugCheck(slug: string, currentSlug: string | null): SlugCheck {
  const [debounced, setDebounced] = useState(slug);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(slug), 350);
    return () => clearTimeout(timer);
  }, [slug]);

  const valid = businessSlugSchema.safeParse(slug).success;
  const debouncedValid = businessSlugSchema.safeParse(debounced).success;
  const unchanged = currentSlug !== null && debounced === currentSlug;
  const { data, isFetching } = useBusinessSlugAvailability(debounced, debouncedValid && !unchanged);
  return {
    valid,
    settled: debounced === slug && !isFetching,
    available: unchanged || (debouncedValid && data?.available === true),
    taken: debouncedValid && !unchanged && data?.available === false,
    checking: isFetching,
  };
}

/** Public link input with the availability icon, error and the resulting URL. */
export function SlugField({
  slug,
  check,
  onChange,
  locked,
}: {
  slug: string;
  check: SlugCheck;
  onChange: (slug: string) => void;
  /** Read-only with this explanation (e.g. the 30-day change cooldown). */
  locked?: string;
}) {
  const { valid, settled, available, taken, checking } = check;
  return (
    <div>
      <FieldLabel htmlFor="slug">{copy.identity.slug}</FieldLabel>
      <div className="relative">
        <Input
          id="slug"
          value={slug}
          readOnly={Boolean(locked)}
          maxLength={BUSINESS_LIMITS.slugMax}
          aria-invalid={(slug.length > 0 && !valid) || taken ? true : undefined}
          aria-describedby={locked ? "slug-url slug-locked" : "slug-url"}
          className={cn("pr-10", locked && "bg-muted text-muted-foreground")}
          onChange={(event) => onChange(event.target.value.toLowerCase().replace(/\s+/g, "-"))}
        />
        <span className="absolute inset-y-0 right-3 flex items-center">
          {locked ? null : checking ? (
            <Loader2 className="size-4 animate-spin text-muted-foreground" aria-hidden="true" />
          ) : settled && valid && available ? (
            <Check className="size-4 text-success" aria-label={copy.identity.slugAvailable} />
          ) : settled && taken ? (
            <X className="size-4 text-destructive" aria-hidden="true" />
          ) : null}
        </span>
      </div>
      {slug.length > 0 && !valid ? (
        <FieldError>{businessSlugSchema.safeParse(slug).error?.issues[0]?.message}</FieldError>
      ) : settled && taken ? (
        <FieldError>{copy.identity.slugTaken}</FieldError>
      ) : null}
      <p
        id="slug-url"
        className={cn(
          "mt-1.5 text-[12px] text-muted-foreground",
          !locked && settled && available && valid && "font-medium text-success",
        )}
      >
        {copy.identity.publicUrl(slug)}
      </p>
      {locked ? (
        <p id="slug-locked" className="mt-1 text-[12px] text-muted-foreground">
          {locked}
        </p>
      ) : null}
    </div>
  );
}
