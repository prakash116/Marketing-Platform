"use client";

import { PageSectionNav } from "@/components/public/page-section-nav";

import { navCopy } from "./copy";
import { SECTION_LABELS, sectionId } from "./sections";

import type { PublicPortfolioSectionKey } from "@aurevia/shared";

export interface SectionNavProps {
  /** The sections the page actually rendered, in order. */
  sections: PublicPortfolioSectionKey[];
}

/** The portfolio's sticky "On this page" bar (see PageSectionNav). */
export function SectionNav({ sections }: SectionNavProps) {
  return (
    <PageSectionNav
      label={navCopy.label}
      sentinelId="portfolio-nav-sentinel"
      sections={sections.map((key) => ({ id: sectionId(key), label: SECTION_LABELS[key] }))}
    />
  );
}
