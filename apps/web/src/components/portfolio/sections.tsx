import type { PublicCreatorProfile, PublicPortfolioSectionKey } from "@aurevia/shared";
import type { ComponentType } from "react";

/**
 * Renders the public portfolio in the creator's saved order. The API already dropped
 * hidden and empty sections, so `profile.sections` is exactly what the page shows.
 * Each section component is registered here; T13–T19 fill them in one at a time.
 */

export interface SectionProps {
  profile: PublicCreatorProfile;
}

/** Anchor id for the sticky nav and the `#about` style deep links. */
export const sectionId = (key: PublicPortfolioSectionKey) => `section-${key}`;

export const SECTION_LABELS: Record<PublicPortfolioSectionKey, string> = {
  about: "About",
  social: "Social",
  work: "Work",
  experience: "Experience",
  training: "Training",
  rates: "Rates",
  reviews: "Reviews",
  connections: "Connections",
};

export type SectionRegistry = Partial<
  Record<PublicPortfolioSectionKey, ComponentType<SectionProps>>
>;

export function PortfolioSections({
  profile,
  registry,
}: {
  profile: PublicCreatorProfile;
  registry: SectionRegistry;
}) {
  return (
    <>
      {profile.sections.map((key) => {
        const Section = registry[key];
        if (!Section) return null;
        return (
          <section
            key={key}
            id={sectionId(key)}
            aria-labelledby={`${sectionId(key)}-title`}
            className="scroll-mt-24"
          >
            <Section profile={profile} />
          </section>
        );
      })}
    </>
  );
}
