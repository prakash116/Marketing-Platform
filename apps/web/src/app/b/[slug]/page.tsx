import { apiPath } from "@aurevia/shared";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { cache } from "react";

import { BusinessFooterCta, BusinessMobileBar } from "@/components/business-public/actions";
import { businessPageCopy as copy } from "@/components/business-public/copy";
import { BusinessHero } from "@/components/business-public/hero";
import { businessNavSections, businessSections } from "@/components/business-public/section-model";
import { BusinessSections } from "@/components/business-public/sections";
import { PageSectionNav } from "@/components/public/page-section-nav";
import { env } from "@/config/env";
import { serverEnv } from "@/config/server-env";

import type { ApiSuccess, PublicBusinessProfile } from "@aurevia/shared";
import type { Metadata } from "next";

type Props = PageProps<"/b/[slug]">;

/**
 * Public business profile. Server-rendered from `GET /public/businesses/:slug` through the
 * internal API origin; `cache` shares one request between the metadata and the page. The
 * payload carries only public fields (no address, GSTIN, contact or verification data), and
 * the viewer-aware buttons hydrate on the client from `/public/businesses/:slug/viewer`.
 */
const getBusiness = cache(async (slug: string): Promise<PublicBusinessProfile | null> => {
  const response = await fetch(
    `${serverEnv.API_INTERNAL_URL}${apiPath(`/public/businesses/${encodeURIComponent(slug)}`)}`,
    { cache: "no-store", signal: AbortSignal.timeout(10_000) },
  );
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Public business request failed (${response.status})`);
  return ((await response.json()) as ApiSuccess<PublicBusinessProfile>).data;
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const business = await getBusiness(slug);
  if (!business) return { title: copy.notFoundTitle, robots: { index: false } };

  const url = `${env.NEXT_PUBLIC_APP_URL}/b/${business.slug}`;
  const title = business.businessName;
  const description =
    business.tagline ??
    copy.metaDescription(business.businessName, business.category, business.city?.name ?? null);
  const image = business.coverUrl ?? business.logoUrl;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      title,
      description,
      url,
      images: image ? [{ url: image, alt: business.businessName }] : undefined,
    },
    twitter: { card: business.coverUrl ? "summary_large_image" : "summary", title, description },
  };
}

export default async function PublicBusinessPage({ params }: Props) {
  const { slug } = await params;
  const business = await getBusiness(slug);
  if (!business) notFound();

  // Role hint only (a non-httpOnly UX cookie): tells the client which buttons to pre-render.
  const roleHint = (await cookies()).get("aurevia_role")?.value ?? null;
  const keys = businessSections(business);

  return (
    <main className="min-h-dvh bg-background">
      <BusinessHero profile={business} roleHint={roleHint} />
      {/* The sticky nav shows once this line has scrolled out of view. */}
      <div id="business-nav-sentinel" aria-hidden="true" />
      <div className="mx-auto flex max-w-5xl flex-col gap-12 px-4 pt-10 pb-32 sm:px-6 lg:gap-16 lg:pb-24">
        <PageSectionNav
          sections={businessNavSections(keys)}
          label={copy.nav.label}
          sentinelId="business-nav-sentinel"
        />
        <BusinessSections profile={business} keys={keys} />
        <BusinessFooterCta profile={business} roleHint={roleHint} />
      </div>
      <BusinessMobileBar profile={business} roleHint={roleHint} />
    </main>
  );
}
