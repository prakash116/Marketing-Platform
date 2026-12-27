import { industriesCopy } from "@/components/industries/copy";
import type { IndustrySlug } from "@/components/industries/industries";
import { industryFaqJsonLd } from "@/components/industries/industry-sections";
import { BRAND_NAME } from "@/config/brand";
import { env } from "@/config/env";

import type { Metadata } from "next";

export function industryMetadata(slug: IndustrySlug): Metadata {
  const copy = industriesCopy.industries[slug];
  const url = `${env.NEXT_PUBLIC_APP_URL}/industries/${slug}`;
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

/** Service + WebPage for the page, plus the FAQPage for its questions. */
export function industryJsonLd(slug: IndustrySlug) {
  const copy = industriesCopy.industries[slug];
  const origin = env.NEXT_PUBLIC_APP_URL.replace(/\/$/, "");
  const url = `${origin}/industries/${slug}`;
  return [
    {
      "@context": "https://schema.org",
      "@type": "Service",
      name: copy.hero.title,
      description: copy.metaDescription,
      serviceType: copy.serviceType,
      areaServed: "IN",
      provider: { "@type": "Organization", name: BRAND_NAME, url: origin },
      url,
    },
    {
      "@context": "https://schema.org",
      "@type": "WebPage",
      name: copy.metaTitle,
      description: copy.metaDescription,
      url,
      isPartOf: { "@type": "WebSite", name: BRAND_NAME, url: origin },
    },
    industryFaqJsonLd(slug),
  ];
}
