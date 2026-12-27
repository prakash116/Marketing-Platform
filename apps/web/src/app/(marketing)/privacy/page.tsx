import { headers } from "next/headers";

import { legalCopy as copy } from "@/components/legal/copy";
import { LegalPage, legalJsonLd } from "@/components/legal/legal-page";
import { BRAND_NAME } from "@/config/brand";
import { env } from "@/config/env";

import type { Metadata } from "next";

const SLUG = "privacy" as const;
const doc = copy.docs[SLUG];

export function generateMetadata(): Metadata {
  const url = `${env.NEXT_PUBLIC_APP_URL}/${SLUG}`;
  return {
    title: { absolute: doc.metaTitle },
    description: doc.metaDescription,
    alternates: { canonical: url },
    robots: { index: true, follow: true },
    openGraph: {
      type: "website",
      siteName: BRAND_NAME,
      locale: "en_IN",
      url,
      title: doc.metaTitle,
      description: doc.metaDescription,
    },
  };
}

/** `/privacy` — a draft legal page; see components/legal/copy.ts for the placeholders. */
export default async function Page() {
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  const origin = env.NEXT_PUBLIC_APP_URL.replace(/\/$/, "");
  return (
    <main className="flex-1 bg-background pb-20 lg:pb-28">
      <script
        type="application/ld+json"
        nonce={nonce}
        // Structured data only: never executed, and every value comes from our own copy/env.
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: JSON.stringify(legalJsonLd(SLUG, origin)) }}
      />
      <LegalPage slug={SLUG} />
    </main>
  );
}
