import { apiPath } from "@aurevia/shared";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { cache } from "react";

import { FooterCta } from "@/components/portfolio/footer-cta";
import { PortfolioHero } from "@/components/portfolio/hero";
import { MobileActionBar } from "@/components/portfolio/mobile-bar";
import { ProfileSidebar } from "@/components/portfolio/profile-sidebar";
import { AboutSection } from "@/components/portfolio/section-about";
import { ExperienceSection, TrainingSection } from "@/components/portfolio/section-experience";
import { SectionNav } from "@/components/portfolio/section-nav";
import { RatesSection } from "@/components/portfolio/section-rates";
import { ConnectionsSection, ReviewsSection } from "@/components/portfolio/section-reviews";
import { SocialSection } from "@/components/portfolio/section-social";
import { WorkSection } from "@/components/portfolio/section-work";
import { PortfolioSections, type SectionRegistry } from "@/components/portfolio/sections";
import { serverEnv } from "@/config/server-env";

import { publicProfileCopy } from "./copy";

import type { ApiSuccess, PublicCreatorProfile } from "@aurevia/shared";
import type { Metadata } from "next";

/**
 * Public portfolio. Server-rendered from `GET /public/creators/:username` through the
 * internal API origin (inside a container the browser-facing URL is the web container
 * itself). `cache` shares one request between the metadata and the page.
 *
 * The API records the profile view and layers the viewer state on top of its 10-minute
 * cache, so the page forwards the access token when the visitor is signed in. The token
 * lives in memory on the client, not in a cookie, so the server can only forward the
 * role hint: the viewer-aware buttons hydrate on the client (T13).
 */
const getProfile = cache(async (username: string): Promise<PublicCreatorProfile | null> => {
  const response = await fetch(
    `${serverEnv.API_INTERNAL_URL}${apiPath(`/public/creators/${encodeURIComponent(username)}`)}`,
    { cache: "no-store", signal: AbortSignal.timeout(10_000) },
  );
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Public profile request failed (${response.status})`);
  return ((await response.json()) as ApiSuccess<PublicCreatorProfile>).data;
});

export async function generateMetadata({ params }: PageProps<"/c/[username]">): Promise<Metadata> {
  const { username } = await params;
  const profile = await getProfile(username);
  if (!profile) return { title: publicProfileCopy.notFoundTitle, robots: { index: false } };

  const title = `${profile.displayName} (@${profile.username})`;
  const description =
    profile.bio ??
    publicProfileCopy.metaDescription(
      profile.displayName,
      profile.headline,
      profile.city?.name ?? null,
    );
  const image = profile.coverUrl ?? profile.avatarUrl;
  return {
    title,
    description,
    alternates: { canonical: profile.portfolioUrl },
    openGraph: {
      type: "profile",
      title,
      description,
      url: profile.portfolioUrl,
      images: image ? [{ url: image, alt: profile.displayName }] : undefined,
    },
    twitter: { card: image ? "summary_large_image" : "summary", title, description },
  };
}

/**
 * Section components are registered as they land (T13–T19). Until then the renderer
 * simply skips a section it has no component for, so the page never shows a stub.
 */
const registry: SectionRegistry = {
  about: AboutSection,
  social: SocialSection,
  work: WorkSection,
  experience: ExperienceSection,
  training: TrainingSection,
  rates: RatesSection,
  reviews: ReviewsSection,
  connections: ConnectionsSection,
};

export default async function PublicProfilePage({ params }: PageProps<"/c/[username]">) {
  const { username } = await params;
  const profile = await getProfile(username);
  if (!profile) notFound();

  // Role hint only (a non-httpOnly UX cookie): tells the hero which buttons to pre-render.
  const roleHint = (await cookies()).get("aurevia_role")?.value ?? null;

  return (
    <main className="min-h-dvh bg-background" data-accent={profile.settings.themeAccent}>
      <PortfolioHero profile={profile} roleHint={roleHint} />
      {/* The sticky nav shows once this line has scrolled out of view. */}
      <div id="portfolio-nav-sentinel" aria-hidden="true" />
      <div className="mx-auto max-w-400 px-4 pt-10 pb-32 sm:px-6 lg:w-[92%] lg:px-0 lg:pb-24">
        <SectionNav sections={profile.sections} />
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-12">
          <div className="flex min-w-0 flex-col gap-14 lg:gap-20">
            <PortfolioSections profile={profile} registry={registry} />
            <FooterCta profile={profile} />
          </div>
          <ProfileSidebar profile={profile} />
        </div>
      </div>
      <MobileActionBar profile={profile} roleHint={roleHint} />
    </main>
  );
}
