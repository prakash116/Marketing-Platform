import { headers } from "next/headers";

import { FinalCta } from "@/components/landing/final-cta";
import { RevealObserver } from "@/components/motion/reveal-observer";
import { SocialHero } from "@/components/social/social-hero";
import {
  CropsSection,
  HandleSection,
  OwnershipSection,
  SocialFaqSection,
  StepsSection,
} from "@/components/social/social-sections";

import { socialJsonLd, socialMetadata } from "./seo";

import type { Metadata } from "next";

export function generateMetadata(): Metadata {
  return socialMetadata();
}

/**
 * `/features/social` — the social publishing service page, linked from the "Social posts"
 * row of the header's Features menu.
 */
export default async function SocialFeaturePage() {
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    <main className="flex-1 bg-background pb-20 lg:pb-28">
      <script
        type="application/ld+json"
        nonce={nonce}
        // Structured data only: never executed, and every value comes from our own copy/env.
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: JSON.stringify(socialJsonLd()) }}
      />
      <RevealObserver />
      <SocialHero />
      <CropsSection />
      <HandleSection />
      <StepsSection />
      <OwnershipSection />
      <SocialFaqSection />
      <FinalCta />
    </main>
  );
}
