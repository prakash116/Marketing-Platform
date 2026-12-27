import { headers } from "next/headers";

import { helpCopy as copy } from "@/components/help/copy";
import { HelpBody, HelpContact, HelpHero, helpJsonLd } from "@/components/help/help-page";
import { RevealObserver } from "@/components/motion/reveal-observer";
import { BRAND_NAME } from "@/config/brand";
import { env } from "@/config/env";

import type { Metadata } from "next";

export function generateMetadata(): Metadata {
  const url = `${env.NEXT_PUBLIC_APP_URL}/help`;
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

/** `/help` — the Resources menu's help centre and the landing FAQ's "Contact us". */
export default async function HelpPage() {
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  const origin = env.NEXT_PUBLIC_APP_URL.replace(/\/$/, "");
  return (
    <main className="flex-1 bg-background pb-20 lg:pb-28">
      <script
        type="application/ld+json"
        nonce={nonce}
        // Structured data only: never executed, and every value comes from our own copy/env.
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: JSON.stringify(helpJsonLd(origin)) }}
      />
      <RevealObserver />
      <HelpHero />
      <HelpBody />
      <HelpContact />
    </main>
  );
}
