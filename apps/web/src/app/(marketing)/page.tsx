import { AudiencePaths } from "@/components/landing/audience-paths";
import { FeaturesSection } from "@/components/landing/features-section";
import { HeroSection } from "@/components/landing/hero-section";
import { HowItWorks } from "@/components/landing/how-it-works";
import { MarketplacePreview } from "@/components/landing/marketplace-preview";
import { ServicesSection } from "@/components/landing/services-section";
import { TrustStrip } from "@/components/landing/trust-strip";
import { BRAND_NAME } from "@/config/brand";
import {
  getAudiences,
  getFeatures,
  getHeroSlides,
  getHowItWorks,
  getMarketplace,
  getServices,
  getTrust,
} from "@/lib/api/site";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { absolute: `${BRAND_NAME} · Turn local potential into lasting business growth` },
  description:
    "Reach customers, collaborate with creators, and track marketing performance in one workspace.",
};

export default async function HomePage() {
  const [slides, trust, audiences, features, services, howItWorks, marketplace] = await Promise.all(
    [
      getHeroSlides(),
      getTrust(),
      getAudiences(),
      getFeatures(),
      getServices(),
      getHowItWorks(),
      getMarketplace(),
    ],
  );

  return (
    // The site header is sticky and transparent here; pull the hero up underneath it.
    <main className="-mt-16 flex-1 lg:-mt-18">
      <HeroSection slides={slides} />

      <TrustStrip trust={trust} />

      <AudiencePaths section={audiences} />

      <FeaturesSection section={features} />

      <ServicesSection section={services} />

      <HowItWorks section={howItWorks} />

      <MarketplacePreview section={marketplace} />
    </main>
  );
}
