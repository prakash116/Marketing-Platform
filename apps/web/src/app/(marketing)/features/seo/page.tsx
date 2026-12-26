import { headers } from "next/headers";

import { FinalCta } from "@/components/landing/final-cta";
import { RevealObserver } from "@/components/motion/reveal-observer";
import { SeoHero } from "@/components/seo/seo-hero";
import {
  AuditSection,
  OwnershipStrip,
  ReviewsSection,
  SeoFaqSection,
  StepsSection,
  WorkSection,
} from "@/components/seo/seo-sections";

import { seoJsonLd, seoMetadata } from "./seo";

import type { Metadata } from "next";

export function generateMetadata(): Metadata {
  return seoMetadata();
}

/**
 * `/features/seo` — the local search and Google Business Profile page, linked
 * from the "SEO + Google Profile" row of the header's Features menu.
 *
 * Ordered as the work itself runs: the search, the audit, what gets fixed, the
 * reviews that follow, and how it starts.
 */
export default async function SeoFeaturePage() {
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    <main className="flex-1 bg-background pb-20 lg:pb-28">
      <script
        type="application/ld+json"
        nonce={nonce}
        // Structured data only: never executed, and every value comes from our own copy/env.
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: JSON.stringify(seoJsonLd()) }}
      />
      <RevealObserver />
      <SeoHero />
      <AuditSection />
      <WorkSection />
      <ReviewsSection />
      <StepsSection />
      <OwnershipStrip />
      <SeoFaqSection />
      <FinalCta />
    </main>
  );
}
