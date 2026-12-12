"use client";

import { BUSINESS_LIMITS, formatISTDate, type BusinessProfileMe } from "@aurevia/shared";
import { useState } from "react";
import { toast } from "sonner";

import { businessOnboardingCopy as onboardingCopy } from "@/components/business-onboarding/copy";
import { SlugField, useSlugCheck } from "@/components/business-onboarding/slug-field";
import { ACCOUNT_TYPES } from "@/components/business-onboarding/step-identity";
import { FieldError, FieldLabel, Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { usePatchBusinessProfile, useSetBusinessSlug } from "@/lib/api/business-profile";
import { ApiError } from "@/lib/api/client";
import { useLookups } from "@/lib/api/lookups";

import { profileEditorCopy as copy } from "./copy";
import {
  isSectionDirty,
  sectionPatch,
  validateSection,
  type FieldErrors,
  type ProfileDraft,
} from "./profile-draft";
import { SectionCard, SectionSave } from "./section-card";

const MESSAGES = {
  nameRequired: copy.basic.nameRequired,
  website: onboardingCopy.about.websiteInvalid,
  founded: onboardingCopy.about.foundedInvalid(new Date().getFullYear()),
};

export function BasicSection({
  profile,
  draft,
  saved,
  onChange,
}: {
  profile: BusinessProfileMe;
  draft: ProfileDraft;
  saved: ProfileDraft;
  onChange: (patch: Partial<ProfileDraft>) => void;
}) {
  const { data: lookups } = useLookups();
  const patch = usePatchBusinessProfile();
  const setSlug = useSetBusinessSlug();
  const slugCheck = useSlugCheck(draft.slug, profile.slug);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitted, setSubmitted] = useState(false);

  const dirty = isSectionDirty("basic", draft, saved);
  const slugChanged = draft.slug !== (profile.slug ?? "");
  const slugLocked = profile.slugChangeAllowedAt
    ? copy.basic.slugLocked(formatISTDate(profile.slugChangeAllowedAt))
    : undefined;
  const pending = patch.isPending || setSlug.isPending;

  const saveSlug = () =>
    setSlug.mutate(
      { slug: draft.slug },
      {
        onSuccess: () => toast.success(copy.saved),
        onError: (error) =>
          toast.error(
            error instanceof ApiError && error.code === "SLUG_CHANGE_TOO_SOON"
              ? onboardingCopy.identity.slugCooldown
              : onboardingCopy.identity.slugTaken,
          ),
      },
    );

  return (
    <SectionCard
      id="basic"
      title={copy.sections.basic.title}
      description={copy.sections.basic.description}
    >
      <form
        noValidate
        className="flex flex-col gap-5"
        onSubmit={(event) => {
          event.preventDefault();
          setSubmitted(true);
          const body = sectionPatch(
            "basic",
            draft,
            (id) => lookups?.cities.find((c) => c.id === id)?.state,
          );
          const result = validateSection(body, MESSAGES);
          const slugOk =
            !slugChanged || (slugCheck.valid && slugCheck.settled && slugCheck.available);
          const required: FieldErrors = {
            ...(draft.categoryId ? {} : { categoryId: onboardingCopy.branding.categoryRequired }),
            ...(draft.cityId ? {} : { cityId: onboardingCopy.branding.cityRequired }),
          };
          if (!result.ok || Object.keys(required).length || !slugOk) {
            setErrors({ ...(result.ok ? {} : result.errors), ...required });
            const first = !result.ok && result.errors.businessName ? "businessName" : null;
            document.getElementById(first ?? (slugOk ? "categoryId" : "slug"))?.focus();
            return;
          }
          setErrors({});
          patch.mutate(result.data, {
            onError: () => toast.error(copy.saveError),
            onSuccess: () => {
              if (slugChanged) saveSlug();
              else toast.success(copy.saved);
            },
          });
        }}
      >
        <fieldset>
          <legend className="mb-2 text-[13px] font-semibold text-foreground">
            {onboardingCopy.identity.accountType}
          </legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {ACCOUNT_TYPES.map((type) => {
              const Icon = type.icon;
              return (
                <label
                  key={type.value}
                  className="flex cursor-pointer gap-3 rounded-xl border border-input bg-card p-3.5 transition-colors duration-150 has-checked:border-primary has-checked:bg-primary-soft has-focus-visible:ring-2 has-focus-visible:ring-ring"
                >
                  <input
                    type="radio"
                    name="accountType"
                    value={type.value}
                    checked={draft.accountType === type.value}
                    onChange={() => onChange({ accountType: type.value })}
                    className="sr-only"
                  />
                  <Icon className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
                  <span>
                    <span className="block text-[14px] font-semibold text-foreground">
                      {type.label}
                    </span>
                    <span className="block text-[12px] text-muted-foreground">{type.hint}</span>
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <div>
          <FieldLabel htmlFor="businessName">{onboardingCopy.identity.name}</FieldLabel>
          <Input
            id="businessName"
            value={draft.businessName}
            maxLength={BUSINESS_LIMITS.businessNameMax}
            aria-invalid={errors.businessName ? true : undefined}
            onChange={(event) => onChange({ businessName: event.target.value })}
          />
          {errors.businessName ? <FieldError>{errors.businessName}</FieldError> : null}
        </div>

        <div>
          <SlugField
            slug={draft.slug}
            check={slugCheck}
            locked={slugLocked}
            onChange={(slug) => onChange({ slug })}
          />
          {slugChanged && !slugLocked && profile.slug ? (
            <p role="status" className="mt-1 text-[12px] text-warning-soft-foreground">
              {copy.basic.slugWarning}
            </p>
          ) : null}
        </div>

        <div>
          <FieldLabel htmlFor="tagline">{copy.basic.tagline}</FieldLabel>
          <Input
            id="tagline"
            value={draft.tagline}
            maxLength={BUSINESS_LIMITS.taglineMax}
            placeholder={copy.basic.taglinePlaceholder}
            onChange={(event) => onChange({ tagline: event.target.value })}
          />
          <p className="mt-1 text-right text-[12px] text-muted-foreground">
            {draft.tagline.length}/{BUSINESS_LIMITS.taglineMax}
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <FieldLabel htmlFor="categoryId">{onboardingCopy.branding.category}</FieldLabel>
            <Select
              value={draft.categoryId}
              onValueChange={(categoryId) => onChange({ categoryId })}
            >
              <SelectTrigger
                id="categoryId"
                aria-invalid={submitted && errors.categoryId ? true : undefined}
              >
                <SelectValue placeholder={onboardingCopy.branding.categoryPlaceholder} />
              </SelectTrigger>
              <SelectContent>
                {lookups?.categories.map((category) => (
                  <SelectItem key={category.id} value={category.id}>
                    {category.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.categoryId ? <FieldError>{errors.categoryId}</FieldError> : null}
          </div>
          <div>
            <FieldLabel htmlFor="cityId">{onboardingCopy.branding.city}</FieldLabel>
            <Select value={draft.cityId} onValueChange={(cityId) => onChange({ cityId })}>
              <SelectTrigger
                id="cityId"
                aria-invalid={submitted && errors.cityId ? true : undefined}
              >
                <SelectValue placeholder={onboardingCopy.branding.cityPlaceholder} />
              </SelectTrigger>
              <SelectContent>
                {lookups?.cities.map((city) => (
                  <SelectItem key={city.id} value={city.id}>
                    {city.name}, {city.state}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.cityId ? <FieldError>{errors.cityId}</FieldError> : null}
          </div>
        </div>

        <SectionSave dirty={dirty} pending={pending} />
      </form>
    </SectionCard>
  );
}
