import { reportsCopy as copy } from "@/components/reports/copy";
import { reportsFaqJsonLd } from "@/components/reports/reports-sections";
import { BRAND_NAME } from "@/config/brand";
import { env } from "@/config/env";

import type { Metadata } from "next";

const PATH = "/features/reports";

export function reportsMetadata(): Metadata {
  const url = `${env.NEXT_PUBLIC_APP_URL}${PATH}`;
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
export function reportsJsonLd() {
  const origin = env.NEXT_PUBLIC_APP_URL.replace(/\/$/, "");
  return [
    {
      "@context": "https://schema.org",
      "@type": "Service",
      name: copy.hero.title,
      description: copy.metaDescription,
      serviceType: "Marketing performance reporting",
      areaServed: "IN",
      provider: { "@type": "Organization", name: BRAND_NAME, url: origin },
      url: `${origin}${PATH}`,
    },
    {
      "@context": "https://schema.org",
      "@type": "WebPage",
      name: copy.metaTitle,
      description: copy.metaDescription,
      url: `${origin}${PATH}`,
      isPartOf: { "@type": "WebSite", name: BRAND_NAME, url: origin },
    },
    reportsFaqJsonLd(),
  ];
}
