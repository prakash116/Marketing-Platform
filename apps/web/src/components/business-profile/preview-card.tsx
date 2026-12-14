"use client";

import { BadgeCheck, Globe, MapPin } from "lucide-react";

import {
  businessOnboardingCopy as onboardingCopy,
  SOCIAL_FIELDS,
} from "@/components/business-onboarding/copy";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { initials } from "@/lib/utils";

import { profileEditorCopy as copy } from "./copy";

import type { ProfileDraft } from "./profile-draft";
import type { BusinessProfileMe, BusinessVisibilityKey } from "@aurevia/shared";

/**
 * Live preview of the public profile's header card, built from the unsaved draft plus the
 * saved images, verification and visibility. Only public fields: nothing from billing.
 */
export function PreviewCard({
  profile,
  draft,
  categoryName,
  cityName,
  caption = true,
}: {
  profile: BusinessProfileMe;
  draft: ProfileDraft;
  categoryName: string | null;
  cityName: string | null;
  /** Off where a surrounding control already names it (the mobile disclosure). */
  caption?: boolean;
}) {
  const name = draft.businessName.trim();
  const accountLabel =
    draft.accountType === "AGENCY"
      ? onboardingCopy.identity.agency
      : onboardingCopy.identity.business;
  const socials = SOCIAL_FIELDS.filter(({ key }) => draft.socials[key].trim());
  const hidden = (Object.keys(profile.visibility) as BusinessVisibilityKey[])
    .filter((key) => !profile.visibility[key])
    .map((key) => copy.visibility.items[key].label);
  const website = draft.website
    .trim()
    .replace(/^https?:\/\//, "")
    .replace(/\/$/, "");

  return (
    <figure aria-label={copy.preview.label} className="flex flex-col gap-2">
      <figcaption className="flex flex-col">
        {caption ? (
          <span className="text-[13px] font-semibold text-foreground">{copy.preview.label}</span>
        ) : null}
        <span className="text-[11px] text-muted-foreground">{copy.preview.hint}</span>
      </figcaption>
      <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
        <div className="aspect-[8/3] w-full bg-gradient-to-br from-primary-soft to-muted">
          {profile.coverUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- presigned media URL
            <img src={profile.coverUrl} alt="" className="size-full object-cover" />
          ) : null}
        </div>
        <div className="px-4 pb-4">
          <Avatar className="-mt-8 size-16 rounded-2xl border-4 border-card bg-card">
            {profile.logoUrl ? <AvatarImage src={profile.logoUrl} alt="" /> : null}
            <AvatarFallback className="rounded-2xl text-[16px]">
              {initials(name || "B")}
            </AvatarFallback>
          </Avatar>
          <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1">
            <p className="text-[17px] leading-6 font-bold break-words text-foreground">
              {name || (
                <span className="text-muted-foreground">{copy.preview.namePlaceholder}</span>
              )}
            </p>
            {profile.verificationStatus === "VERIFIED" ? (
              <BadgeCheck className="size-4.5 text-primary" aria-label={copy.preview.verified} />
            ) : null}
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-muted-foreground">
            <Badge variant="primary">{accountLabel}</Badge>
            {categoryName ? <span>{categoryName}</span> : null}
            {cityName ? (
              <span className="inline-flex items-center gap-1">
                <MapPin className="size-3" aria-hidden="true" />
                {cityName}
              </span>
            ) : null}
          </div>
          <p className="mt-2 text-[13px] text-text-secondary">
            {draft.tagline.trim() || (
              <span className="text-muted-foreground italic">
                {copy.preview.taglinePlaceholder}
              </span>
            )}
          </p>
          {draft.about.trim() ? (
            <p className="mt-2 line-clamp-4 text-[13px] whitespace-pre-line text-muted-foreground">
              {draft.about.trim()}
            </p>
          ) : null}
          {website || socials.length ? (
            <ul className="mt-3 flex flex-wrap gap-1.5">
              {website ? (
                <li className="inline-flex max-w-full items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-[11px] font-medium text-text-secondary">
                  <Globe className="size-3 shrink-0" aria-hidden="true" />
                  <span className="truncate">{website}</span>
                </li>
              ) : null}
              {socials.map(({ key, label }) => (
                <li
                  key={key}
                  className="rounded-full bg-muted px-2.5 py-1 text-[11px] font-medium text-text-secondary"
                >
                  {label}
                </li>
              ))}
            </ul>
          ) : null}
          {hidden.length ? (
            <p className="mt-3 border-t border-border pt-2 text-[11px] text-muted-foreground">
              {copy.preview.hidden(hidden.join(", "))}
            </p>
          ) : null}
        </div>
      </div>
    </figure>
  );
}
