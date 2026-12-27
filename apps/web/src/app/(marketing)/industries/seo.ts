import { INDEX } from "@/components/industries/copy";
import { BRAND_NAME } from "@/config/brand";
import { env } from "@/config/env";

import type { Metadata } from "next";

const PATH = "/industries";

export function industriesIndexMetadata(): Metadata {
  const url = `${env.NEXT_PUBLIC_APP_URL}${PATH}`;
  return {
    title: { absolute: INDEX.metaTitle },
    description: INDEX.metaDescription,
    alternates: { canonical: url },
    robots: { index: true, follow: true },
    openGraph: {
      type: "website",
      siteName: BRAND_NAME,
      locale: "en_IN",
      url,
      title: INDEX.metaTitle,
      description: INDEX.metaDescription,
    },
  };
}

export function industriesIndexJsonLd() {
  const origin = env.NEXT_PUBLIC_APP_URL.replace(/\/$/, "");
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: INDEX.metaTitle,
    description: INDEX.metaDescription,
    url: `${origin}${PATH}`,
    isPartOf: { "@type": "WebSite", name: BRAND_NAME, url: origin },
  };
}
