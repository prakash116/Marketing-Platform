import { headers } from "next/headers";

import { FinalCta } from "@/components/landing/final-cta";
import { RevealObserver } from "@/components/motion/reveal-observer";
import { WhatsappHero } from "@/components/whatsapp/whatsapp-hero";
import {
  AutomateSection,
  OwnershipSection,
  StepsSection,
  WhatsappFaqSection,
} from "@/components/whatsapp/whatsapp-sections";

import { whatsappJsonLd, whatsappMetadata } from "./seo";

import type { Metadata } from "next";

export function generateMetadata(): Metadata {
  return whatsappMetadata();
}

/**
 * `/features/whatsapp` — the WhatsApp automation service page, linked from the "WhatsApp"
 * row of the header's Features menu.
 */
export default async function WhatsappFeaturePage() {
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    <main className="flex-1 bg-background pb-20 lg:pb-28">
      <script
        type="application/ld+json"
        nonce={nonce}
        // Structured data only: never executed, and every value comes from our own copy/env.
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: JSON.stringify(whatsappJsonLd()) }}
      />
      <RevealObserver />
      <WhatsappHero />
      <OwnershipSection />
      <AutomateSection />
      <StepsSection />
      <WhatsappFaqSection />
      <FinalCta />
    </main>
  );
}
