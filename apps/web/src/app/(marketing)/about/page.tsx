import { headers } from "next/headers";

import { AboutHero } from "@/components/about/about-hero";
import {
  AudiencesSection,
  PrinciplesSection,
  ValuesSection,
  WhySection,
} from "@/components/about/about-sections";
import { aboutCopy as copy } from "@/components/about/copy";
import { FinalCta } from "@/components/landing/final-cta";
import { RevealObserver } from "@/components/motion/reveal-observer";
import { BRAND_NAME } from "@/config/brand";
import { env } from "@/config/env";
import { getPublicStats } from "@/lib/api/landing";

import { aboutJsonLd } from "./seo";

import type { Metadata } from "next";

export function generateMetadata(): Metadata {
  const url = `${env.NEXT_PUBLIC_APP_URL}/about`;
  return {
    title: { absolute: copy.metaTitle },
    description: copy.metaDescription,
    alternates: { canonical: url },
    robots: { index: true, follow: true },
    openGraph: {
      type: "website",
      siteName: BRAND_NAME,
      locale: "en_IN",
      url,
      title: copy.metaTitle,
      description: copy.metaDescription,
    },
  };
}

export default async function AboutPage() {
  const [stats, nonce] = await Promise.all([
    getPublicStats(),
    headers().then((h) => h.get("x-nonce") ?? undefined),
  ]);
  return (
    <main className="flex-1 bg-background pb-20 lg:pb-28">
      <script
        type="application/ld+json"
        nonce={nonce}
        // Structured data only: never executed, and every value comes from our own copy/env.
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: JSON.stringify(aboutJsonLd()) }}
      />
      <RevealObserver />
      <AboutHero stats={stats} />
      <WhySection />
      <ValuesSection />
      <AudiencesSection />
      <PrinciplesSection />
      <FinalCta />
    </main>
  );
}
