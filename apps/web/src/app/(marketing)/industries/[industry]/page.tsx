import { headers } from "next/headers";
import { notFound } from "next/navigation";

import { INDUSTRY_SLUGS, isIndustrySlug } from "@/components/industries/industries";
import { IndustryHero } from "@/components/industries/industry-hero";
import {
  HonestyStrip,
  IndustryFaqSection,
  OtherIndustries,
  PlaysSection,
  RhythmSection,
  WeekSection,
} from "@/components/industries/industry-sections";
import { FinalCta } from "@/components/landing/final-cta";
import { RevealObserver } from "@/components/motion/reveal-observer";

import { industryJsonLd, industryMetadata } from "./seo";

import type { Metadata } from "next";

type Props = PageProps<"/industries/[industry]">;

export const dynamicParams = false;

export function generateStaticParams() {
  return INDUSTRY_SLUGS.map((industry) => ({ industry }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { industry } = await params;
  if (!isIndustrySlug(industry)) return {};
  return industryMetadata(industry);
}

/**
 * `/industries/<slug>` — one page per trade from the header's Industries menu.
 *
 * Same spine on every page, in the order a customer meets it: the hero's
 * artefact, the week, what we run, the rhythm (a calendar, a visit or a
 * journey, depending on the trade), what we will not do, the questions.
 * Each page's shell, palette and drawn object are its own.
 */
export default async function IndustryPage({ params }: Props) {
  const { industry } = await params;
  if (!isIndustrySlug(industry)) notFound();
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    <main className="flex-1 bg-background pb-20 lg:pb-28">
      <script
        type="application/ld+json"
        nonce={nonce}
        // Structured data only: never executed, and every value comes from our own copy/env.
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: JSON.stringify(industryJsonLd(industry)) }}
      />
      <RevealObserver />
      <IndustryHero slug={industry} />
      <WeekSection slug={industry} />
      <PlaysSection slug={industry} />
      <RhythmSection slug={industry} />
      <HonestyStrip slug={industry} />
      <IndustryFaqSection slug={industry} />
      <OtherIndustries current={industry} />
      <FinalCta />
    </main>
  );
}
