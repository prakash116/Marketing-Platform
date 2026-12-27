import { headers } from "next/headers";

import { FinalCta } from "@/components/landing/final-cta";
import { RevealObserver } from "@/components/motion/reveal-observer";
import { templatesCopy as copy } from "@/components/templates/copy";
import {
  TemplatesBody,
  TemplatesHero,
  TemplatesRules,
  templatesJsonLd,
} from "@/components/templates/templates-page";
import { BRAND_NAME } from "@/config/brand";
import { env } from "@/config/env";

import type { Metadata } from "next";

export function generateMetadata(): Metadata {
  const url = `${env.NEXT_PUBLIC_APP_URL}/templates`;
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

/** `/templates` — free copy-and-send messages; the Resources menu's promo lands here. */
export default async function TemplatesPage() {
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  const origin = env.NEXT_PUBLIC_APP_URL.replace(/\/$/, "");
  return (
    <main className="flex-1 bg-background pb-20 lg:pb-28">
      <script
        type="application/ld+json"
        nonce={nonce}
        // Structured data only: never executed, and every value comes from our own copy/env.
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: JSON.stringify(templatesJsonLd(origin)) }}
      />
      <RevealObserver />
      <TemplatesHero />
      <TemplatesBody />
      <TemplatesRules />
      <FinalCta />
    </main>
  );
}
