import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { seoJsonLd } from "@/app/(marketing)/features/seo/seo";

import { seoCopy as copy } from "./copy";
import { ProfilePreview } from "./profile-preview";
import { SeoHero } from "./seo-hero";
import { OwnershipSection, SeoFaqSection, StepsSection, WorkSection } from "./seo-sections";

describe("SeoHero", () => {
  it("leads with one primary CTA that records where the visitor came from", () => {
    render(<SeoHero />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(copy.hero.title);
    expect(screen.getByRole("link", { name: copy.hero.primary })).toHaveAttribute(
      "href",
      "/signup?ref=seo",
    );
    // The secondary is an in-page jump, so it must point at a heading this page renders.
    expect(screen.getByRole("link", { name: copy.hero.secondary })).toHaveAttribute(
      "href",
      "#seo-work-title",
    );
  });

  it("shows every assurance pill", () => {
    render(<SeoHero />);
    for (const pill of copy.hero.pills) expect(screen.getByText(pill)).toBeInTheDocument();
  });
});

describe("ProfilePreview", () => {
  it("shows the profile fields and a review with its reply", () => {
    render(<ProfilePreview />);
    const aside = screen.getByRole("complementary", { name: copy.preview.label });
    for (const row of copy.preview.rows) {
      expect(aside).toHaveTextContent(row.name);
      expect(aside).toHaveTextContent(row.detail);
    }
    expect(aside).toHaveTextContent(copy.preview.reviewText);
    expect(aside).toHaveTextContent(copy.preview.replyText);
  });

  it("gives the star row one text label instead of five icon labels", () => {
    render(<ProfilePreview />);
    // Five separately-labelled stars would be read out five times; one sr-only
    // sentence says the same thing once.
    expect(screen.getByText(copy.preview.reviewStars)).toHaveClass("sr-only");
  });
});

describe("OwnershipSection", () => {
  it("states on three cards that the profile and the reviews stay the customer's", () => {
    render(<OwnershipSection />);
    const cards = screen.getAllByRole("listitem");
    expect(cards).toHaveLength(copy.ownership.items.length);
    copy.ownership.items.forEach((item, index) => {
      expect(within(cards[index]!).getByRole("heading", { level: 3 })).toHaveTextContent(
        item.title,
      );
      expect(cards[index]).toHaveTextContent(item.text);
    });
  });
});

describe("WorkSection", () => {
  it("lists all six areas of work under the id the hero links to", () => {
    render(<WorkSection />);
    expect(screen.getByRole("heading", { level: 2 })).toHaveAttribute("id", "seo-work-title");
    expect(screen.getAllByRole("listitem")).toHaveLength(6);
    for (const item of copy.work.items) {
      expect(screen.getByRole("heading", { level: 3, name: item.title })).toBeInTheDocument();
    }
  });
});

describe("StepsSection", () => {
  it("numbers the steps and ends on the approval note", () => {
    render(<StepsSection />);
    const steps = screen.getAllByRole("listitem");
    expect(steps).toHaveLength(copy.steps.items.length);
    expect(steps[0]).toHaveTextContent("01");
    expect(screen.getByText(copy.steps.note)).toBeInTheDocument();
  });
});

describe("SeoFaqSection", () => {
  it("renders every question as a closed details element", () => {
    const { container } = render(<SeoFaqSection />);
    const items = container.querySelectorAll("details");
    expect(items).toHaveLength(copy.faq.items.length);
    for (const item of items) expect(item.open).toBe(false);
    for (const { q } of copy.faq.items) expect(screen.getByText(q)).toBeInTheDocument();
  });

  it("answers the ranking and the fake-review question honestly", () => {
    render(<SeoFaqSection />);
    // These two answers are the reason the FAQ exists. A later edit that softens
    // them into a promise should fail here.
    expect(screen.getByText(/Nobody can promise that/)).toBeInTheDocument();
    expect(screen.getByText(/We will not write reviews, buy them/)).toBeInTheDocument();
  });
});

describe("seoJsonLd", () => {
  it("describes a Service, a WebPage and the FAQ with the same questions as the page", () => {
    const graph = seoJsonLd();
    const byType = (type: string) =>
      graph.find((entry) => entry["@type"] === type) as Record<string, unknown> | undefined;

    expect(byType("Service")?.serviceType).toBe("Local SEO and Google Business Profile management");
    expect(byType("WebPage")?.url).toMatch(/\/features\/seo$/);

    const faq = byType("FAQPage")?.mainEntity as { name: string }[];
    expect(faq.map((entry) => entry.name)).toEqual(copy.faq.items.map((item) => item.q));
  });
});
