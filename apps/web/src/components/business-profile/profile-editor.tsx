"use client";

import { ChevronDown, ExternalLink } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { StepBilling } from "@/components/business-onboarding/step-billing";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useBusinessProfile } from "@/lib/api/business-profile";
import { useLookups } from "@/lib/api/lookups";

import { BasicSection } from "./basic-section";
import { BrandingSection } from "./branding-section";
import { profileEditorCopy as copy } from "./copy";
import { AboutSection, SocialsSection } from "./details-sections";
import { PreviewCard } from "./preview-card";
import { draftFromProfile, isSectionDirty, type ProfileDraft } from "./profile-draft";
import { SectionCard } from "./section-card";
import { VerificationSection } from "./verification-section";
import { VisibilitySection } from "./visibility-section";

import type { BusinessProfileMe } from "@aurevia/shared";

const SECTION_IDS = [
  "basic",
  "branding",
  "about",
  "socials",
  "billing",
  "verification",
  "visibility",
] as const;

/** `/business/profile`: every editable part of the business profile, with a live preview. */
export function ProfileEditor() {
  const { data: profile, isLoading, isError, refetch } = useBusinessProfile();

  if (isLoading) {
    return (
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-4">
        <Skeleton className="h-16 rounded-2xl" />
        <Skeleton className="h-96 rounded-2xl" />
      </div>
    );
  }
  if (isError || !profile) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center gap-3 rounded-2xl border border-border bg-card px-6 py-12 text-center">
        <p className="text-[14px] text-text-secondary">{copy.loadError}</p>
        <Button variant="secondary" onClick={() => void refetch()}>
          {copy.retry}
        </Button>
      </div>
    );
  }
  // Keyed so a different profile (account switch) starts from a fresh draft.
  return <Editor key={profile.id} profile={profile} />;
}

function Editor({ profile }: { profile: BusinessProfileMe }) {
  const { data: lookups } = useLookups();
  const [draft, setDraft] = useState<ProfileDraft>(() => draftFromProfile(profile));
  const saved = draftFromProfile(profile);
  const onChange = (patch: Partial<ProfileDraft>) => setDraft((d) => ({ ...d, ...patch }));

  const dirty =
    isSectionDirty("basic", draft, saved) ||
    isSectionDirty("about", draft, saved) ||
    isSectionDirty("socials", draft, saved);

  // Warn before leaving the page with unsaved text changes.
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const categoryName = lookups?.categories.find((c) => c.id === draft.categoryId)?.name ?? null;
  const cityName = lookups?.cities.find((c) => c.id === draft.cityId)?.name ?? null;
  const preview = (caption: boolean) => (
    <PreviewCard
      profile={profile}
      draft={draft}
      categoryName={categoryName}
      cityName={cityName}
      caption={caption}
    />
  );
  const isPublic = Boolean(profile.slug) && profile.status === "ACTIVE";

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-5">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="font-display text-[24px] leading-8 font-bold text-foreground">
            {copy.title}
          </h1>
          <p className="text-[14px] text-muted-foreground">{copy.subtitle}</p>
          <div className="mt-3 flex max-w-xs items-center gap-3">
            <div
              role="progressbar"
              aria-label={copy.completion(profile.completionPercent)}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={profile.completionPercent}
              className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted"
            >
              <span
                className="block h-full rounded-full bg-primary transition-[width] duration-300"
                style={{ width: `${profile.completionPercent}%` }}
              />
            </div>
            <span className="shrink-0 text-[12px] font-medium text-text-secondary">
              {copy.completion(profile.completionPercent)}
            </span>
          </div>
        </div>
        {isPublic ? (
          <Button asChild variant="secondary" className="self-start sm:self-auto">
            <a href={`/b/${profile.slug}`} target="_blank" rel="noopener noreferrer">
              <ExternalLink aria-hidden="true" />
              {copy.viewPublic}
            </a>
          </Button>
        ) : (
          <p className="max-w-56 text-[12px] text-muted-foreground">{copy.viewPublicHint}</p>
        )}
      </header>

      <nav
        aria-label={copy.sectionsLabel}
        className="-mx-1 [scrollbar-width:none] overflow-x-auto px-1 pb-1"
      >
        <ul className="flex w-max gap-2">
          {SECTION_IDS.map((id) => (
            <li key={id}>
              <a
                href={`#${id}`}
                className="inline-flex h-8 items-center rounded-full border border-border bg-card px-3 text-[13px] font-medium text-text-secondary outline-none hover:border-primary-border hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
              >
                {copy.sections[id].nav}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <details className="group rounded-2xl border border-border bg-card p-4 lg:hidden">
        <summary className="flex cursor-pointer list-none items-center justify-between rounded text-[14px] font-semibold text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring">
          {copy.preview.label}
          <ChevronDown
            className="size-4 text-muted-foreground transition-transform group-open:rotate-180"
            aria-hidden="true"
          />
        </summary>
        <div className="mt-3">{preview(false)}</div>
      </details>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
        <div className="flex min-w-0 flex-col gap-5">
          <BasicSection profile={profile} draft={draft} saved={saved} onChange={onChange} />
          <BrandingSection profile={profile} />
          <AboutSection draft={draft} saved={saved} onChange={onChange} />
          <SocialsSection draft={draft} saved={saved} onChange={onChange} />
          <SectionCard
            id="billing"
            title={copy.sections.billing.title}
            description={copy.sections.billing.description}
          >
            <StepBilling profile={profile} mode="editor" onDone={() => toast.success(copy.saved)} />
          </SectionCard>
          <VerificationSection />
          <VisibilitySection profile={profile} />
        </div>
        <aside className="sticky top-20 hidden lg:block">{preview(true)}</aside>
      </div>
    </div>
  );
}
