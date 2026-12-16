import { faqJsonLd } from "@/components/landing/faq-section";
import { BRAND_NAME } from "@/config/brand";
import { env } from "@/config/env";

import { landingCopy } from "./copy";

import type { Metadata } from "next";

export const OG_IMAGE_PATH = "/og/home.png";

/** Page metadata for `/`: indexable (the root layout is noindex), canonical, OG and Twitter. */
export function landingMetadata(): Metadata {
  const base = new URL(env.NEXT_PUBLIC_APP_URL);
  return {
    metadataBase: base,
    title: { absolute: landingCopy.meta.title },
    description: landingCopy.meta.description,
    alternates: { canonical: "/" },
    robots: { index: true, follow: true },
    openGraph: {
      type: "website",
      siteName: BRAND_NAME,
      locale: "en_IN",
      url: "/",
      title: landingCopy.meta.title,
      description: landingCopy.meta.description,
      images: [{ url: OG_IMAGE_PATH, width: 1200, height: 630, alt: landingCopy.meta.title }],
    },
    twitter: {
      card: "summary_large_image",
      title: landingCopy.meta.title,
      description: landingCopy.meta.description,
      images: [OG_IMAGE_PATH],
    },
  };
}

/** Organization + WebSite (with a SearchAction into the creator directory) + FAQPage. */
export function landingJsonLd() {
  const origin = env.NEXT_PUBLIC_APP_URL.replace(/\/$/, "");
  return [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: BRAND_NAME,
      url: origin,
      logo: `${origin}/icon.svg`,
      areaServed: "IN",
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: BRAND_NAME,
      url: origin,
      inLanguage: "en-IN",
      potentialAction: {
        "@type": "SearchAction",
        target: { "@type": "EntryPoint", urlTemplate: `${origin}/creators?q={search_term_string}` },
        "query-input": "required name=search_term_string",
      },
    },
    faqJsonLd(),
  ];
}
