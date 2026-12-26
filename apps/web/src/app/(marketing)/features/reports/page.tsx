import { headers } from "next/headers";

import { FinalCta } from "@/components/landing/final-cta";
import { RevealObserver } from "@/components/motion/reveal-observer";
import { ReportsHero } from "@/components/reports/reports-hero";
import {
  AnatomySection,
  CadenceSection,
  OwnershipStrip,
  ReportsFaqSection,
  SourcesSection,
} from "@/components/reports/reports-sections";

import { reportsJsonLd, reportsMetadata } from "./seo";

import type { Metadata } from "next";

export function generateMetadata(): Metadata {
  return reportsMetadata();
}

/**
 * `/features/reports` — the monthly reporting page, linked from the "Reports"
 * row of the header's Features menu.
 *
 * Ordered the way the report is read: the sheet itself, what is inside it, where
 * each number came from, and when it arrives.
 */
export default async function ReportsFeaturePage() {
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    <main className="flex-1 bg-background pb-20 lg:pb-28">
      <script
        type="application/ld+json"
        nonce={nonce}
        // Structured data only: never executed, and every value comes from our own copy/env.
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: JSON.stringify(reportsJsonLd()) }}
      />
      <RevealObserver />
      <ReportsHero />
      <AnatomySection />
      <SourcesSection />
      <CadenceSection />
      <OwnershipStrip />
      <ReportsFaqSection />
      <FinalCta />
    </main>
  );
}
