import { pricingCopy as copy } from "@/components/pricing/copy";
import { pricingFaqJsonLd } from "@/components/pricing/pricing-sections";
import { BRAND_NAME } from "@/config/brand";
import { env } from "@/config/env";

import type { Metadata } from "next";

export function pricingMetadata(): Metadata {
  const url = `${env.NEXT_PUBLIC_APP_URL}/pricing`;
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

/** WebPage for /pricing plus the FAQPage for its questions. */
export function pricingJsonLd() {
  const origin = env.NEXT_PUBLIC_APP_URL.replace(/\/$/, "");
  return [
    {
      "@context": "https://schema.org",
      "@type": "WebPage",
      name: copy.metaTitle,
      description: copy.metaDescription,
      url: `${origin}/pricing`,
      isPartOf: { "@type": "WebSite", name: BRAND_NAME, url: origin },
    },
    pricingFaqJsonLd(),
  ];
}
