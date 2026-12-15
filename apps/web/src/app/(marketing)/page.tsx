import { HeroSection } from "@/components/landing/hero-section";
import { JobsStrip } from "@/components/landing/jobs-strip";
import { SplitSection } from "@/components/landing/split-section";
import { TrustSection } from "@/components/landing/trust-section";
import { WorkflowSection } from "@/components/landing/workflow-section";

import { landingCopy } from "./copy";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { absolute: landingCopy.meta.title },
  description: landingCopy.meta.description,
};

export default function HomePage() {
  return (
    // The site header is transparent over the hero; pull the hero up underneath it.
    <main className="-mt-16 flex-1 lg:-mt-18">
      <HeroSection />
      <TrustSection />
      <WorkflowSection />
      <SplitSection />
      <JobsStrip />
    </main>
  );
}
