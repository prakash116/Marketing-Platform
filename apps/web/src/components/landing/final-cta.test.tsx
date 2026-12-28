import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { landingCopy } from "@/app/(marketing)/copy";
import { landingJsonLd, landingMetadata } from "@/app/(marketing)/seo";

import { whatsappHref } from "./final-cta";
import { footerStats, SiteFooterView } from "./site-footer-view";

describe("whatsappHref", () => {
  it("is null without a number and a wa.me link with one", () => {
    expect(whatsappHref(undefined)).toBeNull();
    const href = whatsappHref("919876543210");
    expect(href).toMatch(/^https:\/\/wa\.me\/919876543210\?text=/);
    expect(new URL(href ?? "").searchParams.get("text")).toBe(landingCopy.finalCta.whatsappMessage);
  });
});

describe("SiteFooter", () => {
  it("shows the three public counts, skips zeros and never shows money", () => {
    const stats = footerStats({
      creators: 120,
      businesses: 0,
      jobsPosted: 7,
      paidOutPaise: 999,
      asOf: "2026-12-28T09:00:00.000Z",
    });
    expect(stats.map((s) => s.key)).toEqual(["creators", "jobsPosted"]);
    expect(footerStats(null)).toEqual([]);
  });

  it("renders every column as a labelled nav with real links", () => {
    render(
      <SiteFooterView
        stats={footerStats({
          creators: 120,
          businesses: 40,
          jobsPosted: 7,
          paidOutPaise: 0,
          asOf: "2026-12-28T09:00:00.000Z",
        })}
        industries={[]}
        whatsapp="https://wa.me/919876543210"
      />,
    );
    expect(screen.getByRole("link", { name: landingCopy.footer.whatsapp })).toHaveAttribute(
      "href",
      "https://wa.me/919876543210",
    );
    expect(screen.getByText(landingCopy.footer.stats.creators)).toBeInTheDocument();
    for (const column of landingCopy.footer.columns) {
      const nav = screen.getByRole("navigation", { name: column.title });
      expect(nav).toBeInTheDocument();
    }
    expect(screen.getAllByRole("link", { name: "Browse creators" })[0]).toHaveAttribute(
      "href",
      "/creators",
    );
    expect(screen.getByText(/All rights reserved/)).toBeInTheDocument();
  });
});

describe("landing SEO", () => {
  it("is indexable with an OG image and a search action into /creators", () => {
    const meta = landingMetadata();
    expect(meta.robots).toEqual({ index: true, follow: true });
    expect(meta.openGraph?.images).toEqual([
      expect.objectContaining({ url: "/og/home.png", width: 1200, height: 630 }),
    ]);
    const [org, site, faq] = landingJsonLd();
    expect(org).toMatchObject({ "@type": "Organization" });
    expect(site).toMatchObject({ "@type": "WebSite" });
    expect(JSON.stringify(site)).toContain("/creators?q={search_term_string}");
    expect(faq).toMatchObject({ "@type": "FAQPage" });
  });
});
