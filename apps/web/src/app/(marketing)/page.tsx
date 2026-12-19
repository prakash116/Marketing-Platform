import { headers } from "next/headers";

import { FaqSection } from "@/components/landing/faq-section";
import { FinalCta } from "@/components/landing/final-cta";
import { HeroSection } from "@/components/landing/hero-section";
import { IndustriesSection } from "@/components/landing/industries-section";
import { JobsStrip } from "@/components/landing/jobs-strip";
import { MobileCtaBar } from "@/components/landing/mobile-cta-bar";
import { PricingTeaser } from "@/components/landing/pricing-teaser";
import { ProofSection } from "@/components/landing/proof-section";
import { SplitSection } from "@/components/landing/split-section";
import { TestimonialsSection } from "@/components/landing/testimonials-section";
import { TimeBackSection } from "@/components/landing/time-back-section";
import { TrustSection } from "@/components/landing/trust-section";
import { WorkflowSection } from "@/components/landing/workflow-section";
import { RevealObserver } from "@/components/motion/reveal-observer";

import { landingJsonLd, landingMetadata } from "./seo";

import type { Metadata } from "next";

export function generateMetadata(): Metadata {
  return landingMetadata();
}

export default async function HomePage() {
  // Same per-request CSP nonce the root layout uses: with 'strict-dynamic' every script tag
  // needs it, the JSON-LD block included, even though that one is never executed.
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    // The site header is transparent over the hero; pull the hero up underneath it.
    <main className="-mt-16 flex-1 lg:-mt-18">
      <script
        type="application/ld+json"
        nonce={nonce}
        // Structured data only: never executed, and every value comes from our own copy/env.
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: JSON.stringify(landingJsonLd()) }}
      />
      <RevealObserver />
      <HeroSection />
      <MobileCtaBar />
      <TrustSection />
      <WorkflowSection />
      <SplitSection />
      <JobsStrip />
      <ProofSection />
      <IndustriesSection />
      <TimeBackSection />
      <TestimonialsSection />
      <PricingTeaser />
      <FaqSection />
      <FinalCta />
      {/* Room for the phone-only sticky CTA bar. */}
      <div aria-hidden="true" className="h-16 lg:hidden" />
    </main>
  );
}
