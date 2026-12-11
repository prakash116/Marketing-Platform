"use client";

import {
  BUSINESS_LIMITS,
  businessSlugSchema,
  slugifyBusinessName,
  type BusinessAccountType,
  type BusinessProfileMe,
} from "@aurevia/shared";
import { Building2, Check, Loader2, Megaphone, X } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { FieldError, FieldLabel, Input } from "@/components/ui/input";
import {
  useBusinessSlugAvailability,
  usePatchBusinessProfile,
  useSetBusinessSlug,
} from "@/lib/api/business-profile";
import { ApiError } from "@/lib/api/client";
import { cn } from "@/lib/utils";

import { businessOnboardingCopy as copy } from "./copy";

const TYPES: { value: BusinessAccountType; label: string; hint: string; icon: typeof Building2 }[] =
  [
    {
      value: "BUSINESS",
      label: copy.identity.business,
      hint: copy.identity.businessHint,
      icon: Building2,
    },
    {
      value: "AGENCY",
      label: copy.identity.agency,
      hint: copy.identity.agencyHint,
      icon: Megaphone,
    },
  ];

/** Step 1: account type, name and the public profile link (live availability check). */
export function StepIdentity({
  profile,
  onDone,
}: {
  profile: BusinessProfileMe;
  onDone: () => void;
}) {
  const [accountType, setAccountType] = useState<BusinessAccountType>(profile.accountType);
  const [name, setName] = useState(profile.businessName ?? "");
  const [slug, setSlug] = useState(profile.slug ?? "");
  // Until the owner edits the link by hand, it follows the name.
  const [slugTouched, setSlugTouched] = useState(Boolean(profile.slug));
  const [debounced, setDebounced] = useState(slug);
  const patch = usePatchBusinessProfile();
  const setSlugMutation = useSetBusinessSlug();

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(slug), 350);
    return () => clearTimeout(timer);
  }, [slug]);

  const slugValid = businessSlugSchema.safeParse(slug).success;
  const debouncedValid = businessSlugSchema.safeParse(debounced).success;
  const unchanged = profile.slug !== null && debounced === profile.slug;
  const { data: availability, isFetching } = useBusinessSlugAvailability(
    debounced,
    debouncedValid && !unchanged,
  );
  const settled = debounced === slug && !isFetching;
  const available = unchanged || (debouncedValid && availability?.available === true);
  const taken = debouncedValid && !unchanged && availability?.available === false;
  // i18n-ignore -- comparisons, not JSX text
  const nameValid = name.trim().length > 0 && name.trim().length <= BUSINESS_LIMITS.businessNameMax;
  const canSubmit = nameValid && slugValid && settled && available;
  const pending = patch.isPending || setSlugMutation.isPending;

  return (
    <form
      noValidate
      className="flex flex-col gap-6"
      onSubmit={(event) => {
        event.preventDefault();
        if (!canSubmit) return;
        patch.mutate(
          { accountType, businessName: name.trim() },
          {
            onError: () => toast.error(copy.saveError),
            onSuccess: () => {
              if (slug === profile.slug) {
                onDone();
                return;
              }
              setSlugMutation.mutate(
                { slug },
                {
                  onSuccess: onDone,
                  onError: (error) =>
                    toast.error(
                      error instanceof ApiError && error.code === "SLUG_CHANGE_TOO_SOON"
                        ? copy.identity.slugCooldown
                        : copy.identity.slugTaken,
                    ),
                },
              );
            },
          },
        );
      }}
    >
      <fieldset>
        <legend className="mb-2 text-[13px] font-semibold text-foreground">
          {copy.identity.accountType}
        </legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {TYPES.map((type) => {
            const Icon = type.icon;
            return (
              <label
                key={type.value}
                className="flex cursor-pointer gap-3 rounded-xl border border-input bg-card p-4 transition-colors duration-150 has-checked:border-primary has-checked:bg-primary-soft has-focus-visible:ring-2 has-focus-visible:ring-ring"
              >
                <input
                  type="radio"
                  name="accountType"
                  value={type.value}
                  checked={accountType === type.value}
                  onChange={() => setAccountType(type.value)}
                  className="sr-only"
                />
                <Icon className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
                <span>
                  <span className="block text-[15px] font-semibold text-foreground">
                    {type.label}
                  </span>
                  <span className="block text-[13px] text-muted-foreground">{type.hint}</span>
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <div>
        <FieldLabel htmlFor="businessName">{copy.identity.name}</FieldLabel>
        <Input
          id="businessName"
          value={name}
          maxLength={BUSINESS_LIMITS.businessNameMax}
          placeholder={
            accountType === "AGENCY"
              ? copy.identity.agencyNamePlaceholder
              : copy.identity.namePlaceholder
          }
          onChange={(event) => {
            setName(event.target.value);
            if (!slugTouched) setSlug(slugifyBusinessName(event.target.value || "business"));
          }}
          // eslint-disable-next-line jsx-a11y/no-autofocus
          autoFocus
        />
      </div>

      <div>
        <FieldLabel htmlFor="slug">{copy.identity.slug}</FieldLabel>
        <div className="relative">
          <Input
            id="slug"
            value={slug}
            maxLength={BUSINESS_LIMITS.slugMax}
            aria-invalid={(slug.length > 0 && !slugValid) || taken ? true : undefined}
            aria-describedby="slug-url"
            className="pr-10"
            onChange={(event) => {
              setSlugTouched(true);
              setSlug(event.target.value.toLowerCase().replace(/\s+/g, "-"));
            }}
          />
          <span className="absolute inset-y-0 right-3 flex items-center">
            {isFetching ? (
              <Loader2 className="size-4 animate-spin text-muted-foreground" aria-hidden="true" />
            ) : settled && slugValid && available ? (
              <Check className="size-4 text-success" aria-label={copy.identity.slugAvailable} />
            ) : settled && taken ? (
              <X className="size-4 text-destructive" aria-hidden="true" />
            ) : null}
          </span>
        </div>
        {slug.length > 0 && !slugValid ? (
          <FieldError>{businessSlugSchema.safeParse(slug).error?.issues[0]?.message}</FieldError>
        ) : settled && taken ? (
          <FieldError>{copy.identity.slugTaken}</FieldError>
        ) : null}
        <p
          id="slug-url"
          className={cn(
            "mt-1.5 text-[12px] text-muted-foreground",
            settled && available && slugValid && "font-medium text-success",
          )}
        >
          {copy.identity.publicUrl(slug)}
        </p>
      </div>

      <Button type="submit" size="lg" loading={pending} disabled={!canSubmit}>
        {pending ? copy.saving : copy.next}
      </Button>
    </form>
  );
}
