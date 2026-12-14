"use client";

import { BUSINESS_LIMITS, TEAM_SIZE_LABELS, TEAM_SIZES, type TeamSize } from "@aurevia/shared";
import { useState } from "react";
import { toast } from "sonner";

import {
  businessOnboardingCopy as onboardingCopy,
  SOCIAL_FIELDS,
} from "@/components/business-onboarding/copy";
import { FieldError, FieldLabel, Input, Textarea } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { usePatchBusinessProfile } from "@/lib/api/business-profile";
import { useLookups } from "@/lib/api/lookups";

import { profileEditorCopy as copy } from "./copy";
import {
  isSectionDirty,
  sectionPatch,
  validateSection,
  type DraftSection,
  type FieldErrors,
  type ProfileDraft,
} from "./profile-draft";
import { SectionCard, SectionSave } from "./section-card";

import type { SyntheticEvent } from "react";

const CURRENT_YEAR = new Date().getFullYear();
const MESSAGES = {
  nameRequired: copy.basic.nameRequired,
  website: onboardingCopy.about.websiteInvalid,
  founded: onboardingCopy.about.foundedInvalid(CURRENT_YEAR),
};

interface SectionProps {
  draft: ProfileDraft;
  saved: ProfileDraft;
  onChange: (patch: Partial<ProfileDraft>) => void;
}

/** Validate + PATCH one text section; returns the submit handler and its state. */
function useSectionSubmit(section: DraftSection, draft: ProfileDraft) {
  const patch = usePatchBusinessProfile();
  const [errors, setErrors] = useState<FieldErrors>({});
  const onSubmit = (event: SyntheticEvent) => {
    event.preventDefault();
    const result = validateSection(
      sectionPatch(section, draft, () => undefined),
      MESSAGES,
    );
    if (!result.ok) {
      setErrors(result.errors);
      const first = Object.keys(result.errors)[0];
      if (first) document.getElementById(first === "socials" ? "social-instagram" : first)?.focus();
      return;
    }
    setErrors({});
    patch.mutate(result.data, {
      onSuccess: () => toast.success(copy.saved),
      onError: () => toast.error(copy.saveError),
    });
  };
  return { onSubmit, errors, pending: patch.isPending };
}

export function AboutSection({ draft, saved, onChange }: SectionProps) {
  const { data: lookups } = useLookups();
  const { onSubmit, errors, pending } = useSectionSubmit("about", draft);

  return (
    <SectionCard
      id="about"
      title={copy.sections.about.title}
      description={copy.sections.about.description}
    >
      <form noValidate className="flex flex-col gap-5" onSubmit={onSubmit}>
        <div>
          <FieldLabel htmlFor="about">{onboardingCopy.about.about}</FieldLabel>
          <Textarea
            id="about"
            rows={6}
            value={draft.about}
            maxLength={BUSINESS_LIMITS.aboutMax}
            placeholder={onboardingCopy.about.aboutPlaceholder}
            onChange={(event) => onChange({ about: event.target.value })}
          />
          <p className="mt-1 text-right text-[12px] text-muted-foreground">
            {draft.about.length}/{BUSINESS_LIMITS.aboutMax}
          </p>
        </div>

        <div>
          <FieldLabel htmlFor="website">{onboardingCopy.about.website}</FieldLabel>
          <Input
            id="website"
            type="url"
            inputMode="url"
            value={draft.website}
            maxLength={BUSINESS_LIMITS.websiteMax}
            placeholder={onboardingCopy.about.websitePlaceholder}
            aria-invalid={errors.website ? true : undefined}
            onChange={(event) => onChange({ website: event.target.value })}
          />
          {errors.website ? <FieldError>{errors.website}</FieldError> : null}
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <FieldLabel htmlFor="teamSize">{onboardingCopy.about.teamSize}</FieldLabel>
            <Select
              value={draft.teamSize}
              onValueChange={(value) => onChange({ teamSize: value as TeamSize })}
            >
              <SelectTrigger id="teamSize">
                <SelectValue placeholder={onboardingCopy.about.teamSizePlaceholder} />
              </SelectTrigger>
              <SelectContent>
                {TEAM_SIZES.map((size) => (
                  <SelectItem key={size} value={size}>
                    {TEAM_SIZE_LABELS[size]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <FieldLabel htmlFor="foundedYear">{onboardingCopy.about.founded}</FieldLabel>
            <Input
              id="foundedYear"
              inputMode="numeric"
              value={draft.foundedYear}
              maxLength={4}
              placeholder={String(CURRENT_YEAR - 5)}
              aria-invalid={errors.foundedYear ? true : undefined}
              onChange={(event) => onChange({ foundedYear: event.target.value.replace(/\D/g, "") })}
            />
            {errors.foundedYear ? <FieldError>{errors.foundedYear}</FieldError> : null}
          </div>
        </div>

        <fieldset>
          <legend className="mb-1.5 text-[13px] font-semibold text-foreground">
            {onboardingCopy.about.languages}
          </legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {lookups?.languages.map((language) => {
              const checked = draft.languages.includes(language.code);
              const atMax = !checked && draft.languages.length >= BUSINESS_LIMITS.languagesMax;
              return (
                <label
                  key={language.code}
                  className="flex h-9 cursor-pointer items-center justify-center rounded-lg border border-input bg-card text-[13px] font-medium text-text-secondary transition-colors duration-150 has-checked:border-primary has-checked:bg-primary-soft has-checked:text-primary-soft-foreground has-focus-visible:ring-2 has-focus-visible:ring-ring has-disabled:cursor-not-allowed has-disabled:opacity-50"
                >
                  <input
                    type="checkbox"
                    className="sr-only"
                    checked={checked}
                    disabled={atMax}
                    onChange={() =>
                      onChange({
                        languages: checked
                          ? draft.languages.filter((c) => c !== language.code)
                          : [...draft.languages, language.code],
                      })
                    }
                  />
                  {language.label}
                </label>
              );
            })}
          </div>
        </fieldset>

        <SectionSave dirty={isSectionDirty("about", draft, saved)} pending={pending} />
      </form>
    </SectionCard>
  );
}

export function SocialsSection({ draft, saved, onChange }: SectionProps) {
  const { onSubmit, errors, pending } = useSectionSubmit("socials", draft);
  return (
    <SectionCard
      id="socials"
      title={copy.sections.socials.title}
      description={copy.sections.socials.description}
    >
      <form noValidate onSubmit={onSubmit}>
        <div className="grid gap-4 sm:grid-cols-2">
          {SOCIAL_FIELDS.map(({ key, label }) => (
            <div key={key}>
              <FieldLabel htmlFor={`social-${key}`}>{label}</FieldLabel>
              <Input
                id={`social-${key}`}
                value={draft.socials[key]}
                maxLength={BUSINESS_LIMITS.socialMax}
                aria-invalid={errors[key] ? true : undefined}
                onChange={(event) =>
                  onChange({ socials: { ...draft.socials, [key]: event.target.value } })
                }
              />
              {errors[key] ? <FieldError>{errors[key]}</FieldError> : null}
            </div>
          ))}
        </div>
        <SectionSave dirty={isSectionDirty("socials", draft, saved)} pending={pending} />
      </form>
    </SectionCard>
  );
}
