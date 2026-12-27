import { headers } from "next/headers";

import {
  IndustriesGrid,
  IndustriesIndexHero,
  IndexPhoto,
  NotListedPanel,
  WhySection,
} from "@/components/industries/industries-index";
import { FinalCta } from "@/components/landing/final-cta";
import { RevealObserver } from "@/components/motion/reveal-observer";

import { industriesIndexJsonLd, industriesIndexMetadata } from "./seo";

import type { Metadata } from "next";

export function generateMetadata(): Metadata {
  return industriesIndexMetadata();
}

/** `/industries` — the "All industries" link in the header menu: six tiles, one per trade. */
export default async function IndustriesPage() {
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    <main className="flex-1 bg-background pb-20 lg:pb-28">
      <script
        type="application/ld+json"
        nonce={nonce}
        // Structured data only: never executed, and every value comes from our own copy/env.
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: JSON.stringify(industriesIndexJsonLd()) }}
      />
      <RevealObserver />
      <IndustriesIndexHero />
      <IndustriesGrid />
      <IndexPhoto />
      <WhySection />
      <NotListedPanel />
      <FinalCta />
    </main>
  );
}
