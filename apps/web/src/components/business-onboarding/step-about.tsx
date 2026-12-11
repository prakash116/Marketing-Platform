"use client";

import {
  BUSINESS_LIMITS,
  TEAM_SIZE_LABELS,
  TEAM_SIZES,
  type BusinessProfileMe,
  type BusinessSocials,
  type TeamSize,
} from "@aurevia/shared";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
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

import { businessOnboardingCopy as copy, SOCIAL_FIELDS } from "./copy";

type SocialKey = (typeof SOCIAL_FIELDS)[number]["key"];

const CURRENT_YEAR = new Date().getFullYear();

function validWebsite(value: string): boolean {
  if (!value) return true;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

/** Step 3: about, website, socials, languages, team size, founded year. Everything optional. */
export function StepAbout({ profile, onDone }: { profile: BusinessProfileMe; onDone: () => void }) {
  const { data: lookups } = useLookups();
  const patch = usePatchBusinessProfile();
  const [about, setAbout] = useState(profile.about ?? "");
  const [website, setWebsite] = useState(profile.website ?? "");
  const [socials, setSocials] = useState<Record<SocialKey, string>>(() => {
    const s = profile.socials ?? {};
    return {
      instagram: s.instagram ?? "",
      youtube: s.youtube ?? "",
      facebook: s.facebook ?? "",
      linkedin: s.linkedin ?? "",
      x: s.x ?? "",
    };
  });
  const [languages, setLanguages] = useState<string[]>(profile.languages);
  const [teamSize, setTeamSize] = useState<TeamSize | "">(profile.teamSize ?? "");
  const [founded, setFounded] = useState(profile.foundedYear ? String(profile.foundedYear) : "");
  const [submitted, setSubmitted] = useState(false);

  const websiteOk = validWebsite(website.trim());
  const foundedNum = founded ? Number(founded) : null;
  const foundedOk =
    foundedNum === null ||
    // i18n-ignore -- comparisons, not JSX text
    (Number.isInteger(foundedNum) && foundedNum >= 1900 && foundedNum <= CURRENT_YEAR);

  return (
    <form
      noValidate
      className="flex flex-col gap-6"
      onSubmit={(event) => {
        event.preventDefault();
        setSubmitted(true);
        if (!websiteOk || !foundedOk) return;
        const cleanSocials: BusinessSocials = {};
        for (const { key } of SOCIAL_FIELDS) {
          const v = socials[key].trim();
          if (v) cleanSocials[key] = v;
        }
        patch.mutate(
          {
            about: about.trim() || null,
            website: website.trim() || null,
            socials: Object.keys(cleanSocials).length ? cleanSocials : null,
            languages,
            teamSize: teamSize || null,
            foundedYear: foundedNum,
          },
          { onSuccess: onDone, onError: () => toast.error(copy.saveError) },
        );
      }}
    >
      <div>
        <FieldLabel htmlFor="about">{copy.about.about}</FieldLabel>
        <Textarea
          id="about"
          rows={5}
          value={about}
          maxLength={BUSINESS_LIMITS.aboutMax}
          placeholder={copy.about.aboutPlaceholder}
          onChange={(event) => setAbout(event.target.value)}
        />
        <p className="mt-1 text-right text-[12px] text-muted-foreground">
          {about.length}/{BUSINESS_LIMITS.aboutMax}
        </p>
      </div>

      <div>
        <FieldLabel htmlFor="website">{copy.about.website}</FieldLabel>
        <Input
          id="website"
          type="url"
          inputMode="url"
          value={website}
          maxLength={BUSINESS_LIMITS.websiteMax}
          placeholder={copy.about.websitePlaceholder}
          aria-invalid={submitted && !websiteOk ? true : undefined}
          onChange={(event) => setWebsite(event.target.value)}
        />
        {submitted && !websiteOk ? <FieldError>{copy.about.websiteInvalid}</FieldError> : null}
      </div>

      <fieldset>
        <legend className="text-[13px] font-semibold text-foreground">{copy.about.socials}</legend>
        <p className="mb-2 text-[12px] text-muted-foreground">{copy.about.socialsHint}</p>
        <div className="grid gap-3 sm:grid-cols-2">
          {SOCIAL_FIELDS.map(({ key, label }) => (
            <div key={key}>
              <FieldLabel htmlFor={`social-${key}`} className="font-medium">
                {label}
              </FieldLabel>
              <Input
                id={`social-${key}`}
                value={socials[key]}
                maxLength={BUSINESS_LIMITS.socialMax}
                onChange={(event) => setSocials((s) => ({ ...s, [key]: event.target.value }))}
              />
            </div>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="mb-1.5 text-[13px] font-semibold text-foreground">
          {copy.about.languages}
        </legend>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {lookups?.languages.map((language) => {
            const checked = languages.includes(language.code);
            const atMax = !checked && languages.length >= BUSINESS_LIMITS.languagesMax;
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
                    setLanguages((list) =>
                      checked ? list.filter((c) => c !== language.code) : [...list, language.code],
                    )
                  }
                />
                {language.label}
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <FieldLabel htmlFor="teamSize">{copy.about.teamSize}</FieldLabel>
          <Select value={teamSize} onValueChange={(v) => setTeamSize(v as TeamSize)}>
            <SelectTrigger id="teamSize">
              <SelectValue placeholder={copy.about.teamSizePlaceholder} />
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
          <FieldLabel htmlFor="founded">{copy.about.founded}</FieldLabel>
          <Input
            id="founded"
            inputMode="numeric"
            value={founded}
            maxLength={4}
            placeholder={String(CURRENT_YEAR - 5)}
            aria-invalid={submitted && !foundedOk ? true : undefined}
            onChange={(event) => setFounded(event.target.value.replace(/\D/g, ""))}
          />
          {submitted && !foundedOk ? (
            <FieldError>{copy.about.foundedInvalid(CURRENT_YEAR)}</FieldError>
          ) : null}
        </div>
      </div>

      <Button type="submit" size="lg" loading={patch.isPending}>
        {patch.isPending ? copy.saving : copy.next}
      </Button>
    </form>
  );
}
