import { DEFAULT_PAYMENT_RATES } from "@aurevia/shared";
import { headers } from "next/headers";

import { FinalCta } from "@/components/landing/final-cta";
import { RevealObserver } from "@/components/motion/reveal-observer";
import { PricingCalculator } from "@/components/pricing/pricing-calculator";
import { PricingHero } from "@/components/pricing/pricing-hero";
import {
  BandsSection,
  IncludedSection,
  PricingFaqSection,
} from "@/components/pricing/pricing-sections";
import { getPublicPricing } from "@/lib/api/landing";

import { pricingJsonLd, pricingMetadata } from "./seo";

import type { Metadata } from "next";

export function generateMetadata(): Metadata {
  return pricingMetadata();
}

export default async function PricingPage() {
  const [live, nonce] = await Promise.all([
    getPublicPricing(),
    headers().then((h) => h.get("x-nonce") ?? undefined),
  ]);
  // The hero shows percentages only when they are live; the calculator always needs a set of
  // rates, and the defaults are the same ones the API falls back to when a setting is missing.
  const rates = live ?? DEFAULT_PAYMENT_RATES;
  return (
    <main className="flex-1 bg-background pb-20 lg:pb-28">
      <script
        type="application/ld+json"
        nonce={nonce}
        // Structured data only: never executed, and every value comes from our own copy/env.
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: JSON.stringify(pricingJsonLd()) }}
      />
      <RevealObserver />
      <PricingHero rates={live} />
      <PricingCalculator rates={rates} />
      <IncludedSection />
      <BandsSection />
      <PricingFaqSection />
      <FinalCta />
    </main>
  );
}
