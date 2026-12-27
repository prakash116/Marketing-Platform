import { headers } from "next/headers";

import { demoCopy as copy } from "@/components/demo/copy";
import { DemoPage } from "@/components/demo/demo-page";
import { RevealObserver } from "@/components/motion/reveal-observer";
import { BRAND_NAME } from "@/config/brand";
import { env } from "@/config/env";

import { demoJsonLd } from "./seo";

import type { Metadata } from "next";

export function generateMetadata(): Metadata {
  const url = `${env.NEXT_PUBLIC_APP_URL}/demo`;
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

/** `/demo` — the header's "Book a demo" and the Features menu promo land here. */
export default async function Page() {
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    <main className="flex-1 bg-background">
      <script
        type="application/ld+json"
        nonce={nonce}
        // Structured data only: never executed, and every value comes from our own copy/env.
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: JSON.stringify(demoJsonLd()) }}
      />
      <RevealObserver />
      <DemoPage />
    </main>
  );
}
