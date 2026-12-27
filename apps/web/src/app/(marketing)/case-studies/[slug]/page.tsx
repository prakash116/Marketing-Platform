import { headers } from "next/headers";
import { notFound } from "next/navigation";

import { CaseStudyPage, caseStudyJsonLd } from "@/components/case-studies/case-study";
import { CASE_SLUGS, caseStudiesCopy as copy, isCaseSlug } from "@/components/case-studies/copy";
import { RevealObserver } from "@/components/motion/reveal-observer";
import { BRAND_NAME } from "@/config/brand";
import { env } from "@/config/env";

import type { Metadata } from "next";

type Props = PageProps<"/case-studies/[slug]">;

export const dynamicParams = false;

export function generateStaticParams() {
  return CASE_SLUGS.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  if (!isCaseSlug(slug)) return {};
  const s = copy.studies[slug];
  const url = `${env.NEXT_PUBLIC_APP_URL}/case-studies/${slug}`;
  return {
    title: { absolute: s.metaTitle },
    description: s.metaDescription,
    alternates: { canonical: url },
    robots: { index: true, follow: true },
    openGraph: {
      type: "article",
      siteName: BRAND_NAME,
      locale: "en_IN",
      url,
      title: s.metaTitle,
      description: s.metaDescription,
    },
  };
}

/** `/case-studies/<slug>` — one worked example, written as a field notebook. */
export default async function Page({ params }: Props) {
  const { slug } = await params;
  if (!isCaseSlug(slug)) notFound();
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  const origin = env.NEXT_PUBLIC_APP_URL.replace(/\/$/, "");
  return (
    <main className="flex-1 bg-background pb-20 lg:pb-28">
      <script
        type="application/ld+json"
        nonce={nonce}
        // Structured data only: never executed, and every value comes from our own copy/env.
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: JSON.stringify(caseStudyJsonLd(slug, origin)) }}
      />
      <RevealObserver />
      <CaseStudyPage slug={slug} />
    </main>
  );
}
