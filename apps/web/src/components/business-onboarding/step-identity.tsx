"use client";

import {
  BUSINESS_LIMITS,
  slugifyBusinessName,
  type BusinessAccountType,
  type BusinessProfileMe,
} from "@aurevia/shared";
import { Building2, Megaphone } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { FieldLabel, Input } from "@/components/ui/input";
import { usePatchBusinessProfile, useSetBusinessSlug } from "@/lib/api/business-profile";
import { ApiError } from "@/lib/api/client";

import { businessOnboardingCopy as copy } from "./copy";
import { SlugField, useSlugCheck } from "./slug-field";

export const ACCOUNT_TYPES: {
  value: BusinessAccountType;
  label: string;
  hint: string;
  icon: typeof Building2;
}[] = [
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
  const patch = usePatchBusinessProfile();
  const setSlugMutation = useSetBusinessSlug();
  const slugCheck = useSlugCheck(slug, profile.slug);
  // i18n-ignore -- comparisons, not JSX text
  const nameValid = name.trim().length > 0 && name.trim().length <= BUSINESS_LIMITS.businessNameMax;
  const canSubmit = nameValid && slugCheck.valid && slugCheck.settled && slugCheck.available;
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
          {ACCOUNT_TYPES.map((type) => {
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

      <SlugField
        slug={slug}
        check={slugCheck}
        onChange={(value) => {
          setSlugTouched(true);
          setSlug(value);
        }}
      />

      <Button type="submit" size="lg" loading={pending} disabled={!canSubmit}>
        {pending ? copy.saving : copy.next}
      </Button>
    </form>
  );
}
