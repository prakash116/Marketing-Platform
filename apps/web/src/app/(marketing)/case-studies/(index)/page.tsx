import { headers } from "next/headers";

import {
  CaseIndexGrid,
  CaseIndexHero,
  caseIndexJsonLd,
} from "@/components/case-studies/case-study";
import { caseStudiesCopy as copy } from "@/components/case-studies/copy";
import { FinalCta } from "@/components/landing/final-cta";
import { RevealObserver } from "@/components/motion/reveal-observer";
import { BRAND_NAME } from "@/config/brand";
import { env } from "@/config/env";

import type { Metadata } from "next";

export function generateMetadata(): Metadata {
  const url = `${env.NEXT_PUBLIC_APP_URL}/case-studies`;
  return {
    title: { absolute: copy.index.metaTitle },
    description: copy.index.metaDescription,
    alternates: { canonical: url },
    robots: { index: true, follow: true },
    openGraph: {
      type: "website",
      siteName: BRAND_NAME,
      locale: "en_IN",
      url,
      title: copy.index.metaTitle,
      description: copy.index.metaDescription,
    },
  };
}

/** `/case-studies` — three worked examples. Sits in `(index)` so its loading file never wraps `[slug]`. */
export default async function CaseStudiesIndexPage() {
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  const origin = env.NEXT_PUBLIC_APP_URL.replace(/\/$/, "");
  return (
    <main className="flex-1 bg-background pb-20 lg:pb-28">
      <script
        type="application/ld+json"
        nonce={nonce}
        // Structured data only: never executed, and every value comes from our own copy/env.
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: JSON.stringify(caseIndexJsonLd(origin)) }}
      />
      <RevealObserver />
      <CaseIndexHero />
      <CaseIndexGrid />
      <FinalCta />
    </main>
  );
}
