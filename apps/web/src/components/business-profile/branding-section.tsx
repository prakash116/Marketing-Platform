"use client";

import { MediaPurpose, type BusinessProfileMe } from "@aurevia/shared";
import { toast } from "sonner";

import { businessOnboardingCopy as onboardingCopy } from "@/components/business-onboarding/copy";
import { ImagePicker } from "@/components/business-onboarding/image-picker";
import { usePatchBusinessProfile } from "@/lib/api/business-profile";

import { profileEditorCopy as copy } from "./copy";
import { SectionCard } from "./section-card";

type ImageField = "logoMediaId" | "coverMediaId";

/** Logo (1:1) and cover (8:3): pick → crop → upload → saved straight away. */
export function BrandingSection({ profile }: { profile: BusinessProfileMe }) {
  const patch = usePatchBusinessProfile();
  const save = (field: ImageField, mediaId: string | null) =>
    patch.mutate(
      { [field]: mediaId },
      {
        onSuccess: () => toast.success(copy.saved),
        onError: () => toast.error(copy.saveError),
      },
    );
  const savingField = (field: ImageField) =>
    patch.isPending && patch.variables[field] !== undefined;

  return (
    <SectionCard
      id="branding"
      title={copy.sections.branding.title}
      description={copy.sections.branding.description}
    >
      <div className="flex flex-col gap-6">
        <ImagePicker
          id="logo"
          label={onboardingCopy.branding.logo}
          hint={onboardingCopy.branding.logoHint}
          purpose={MediaPurpose.LOGO}
          url={profile.logoUrl}
          variant="logo"
          saving={savingField("logoMediaId")}
          onUploaded={(id) => save("logoMediaId", id)}
          onRemove={() => save("logoMediaId", null)}
        />
        <ImagePicker
          id="cover"
          label={onboardingCopy.branding.cover}
          hint={onboardingCopy.branding.coverHint}
          purpose={MediaPurpose.COVER}
          url={profile.coverUrl}
          variant="cover"
          saving={savingField("coverMediaId")}
          onUploaded={(id) => save("coverMediaId", id)}
          onRemove={() => save("coverMediaId", null)}
        />
      </div>
    </SectionCard>
  );
}
