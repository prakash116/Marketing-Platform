import { headers } from "next/headers";

import { AdsHero } from "@/components/ads/ads-hero";
import {
  AdsFaqSection,
  FunnelSection,
  OwnershipSection,
  PracticeSection,
  SetupSection,
  StepsSection,
} from "@/components/ads/ads-sections";
import { FinalCta } from "@/components/landing/final-cta";
import { RevealObserver } from "@/components/motion/reveal-observer";

import { adsJsonLd, adsMetadata } from "./seo";

import type { Metadata } from "next";

export function generateMetadata(): Metadata {
  return adsMetadata();
}

/**
 * `/features/ads` — the Meta and Google ads service page, linked from the
 * "Ads (Meta + Google)" row of the header's Features menu.
 */
export default async function AdsFeaturePage() {
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    <main className="flex-1 bg-background pb-20 lg:pb-28">
      <script
        type="application/ld+json"
        nonce={nonce}
        // Structured data only: never executed, and every value comes from our own copy/env.
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: JSON.stringify(adsJsonLd()) }}
      />
      <RevealObserver />
      <AdsHero />
      <FunnelSection />
      <SetupSection />
      <StepsSection />
      <PracticeSection />
      <OwnershipSection />
      <AdsFaqSection />
      <FinalCta />
    </main>
  );
}
