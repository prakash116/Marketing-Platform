import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { seoJsonLd } from "@/app/(marketing)/features/seo/seo";

import { seoCopy as copy } from "./copy";
import { MapSearch } from "./map-search";
import { SeoHero } from "./seo-hero";
import {
  AuditSection,
  OwnershipStrip,
  ReviewsSection,
  SeoFaqSection,
  StepsSection,
  WorkSection,
} from "./seo-sections";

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

  it("opens on the search a customer types, not on our own words", () => {
    render(<SeoHero />);
    expect(screen.getByText(copy.hero.searchQuery)).toBeInTheDocument();
    for (const item of copy.hero.assurances) expect(screen.getByText(item)).toBeInTheDocument();
  });
});

describe("MapSearch", () => {
  it("shows the nearby results with the complete profile marked", () => {
    render(<MapSearch />);
    const figure = screen.getByRole("figure", { name: copy.map.label });
    for (const result of copy.map.results) {
      expect(figure).toHaveTextContent(result.name);
      expect(figure).toHaveTextContent(result.meta);
    }
    expect(figure).toHaveTextContent(copy.map.note);
  });

  it("marks exactly one result as the complete one", () => {
    // The contrast only works if a single listing stands out.
    const highlighted = copy.map.results.filter((result) => result.highlight);
    expect(highlighted).toHaveLength(1);
  });
});

describe("AuditSection", () => {
  it("pairs every problem with what it becomes", () => {
    render(<AuditSection />);
    const rows = screen.getAllByRole("listitem");
    expect(rows).toHaveLength(copy.audit.rows.length);
    copy.audit.rows.forEach((row, index) => {
      expect(rows[index]).toHaveTextContent(row.found);
      expect(rows[index]).toHaveTextContent(row.fixed);
    });
  });
});

describe("WorkSection", () => {
  it("lists every area of work under the id the hero links to", () => {
    render(<WorkSection />);
    expect(screen.getByRole("heading", { level: 2 })).toHaveAttribute("id", "seo-work-title");
    expect(screen.getAllByRole("listitem")).toHaveLength(copy.work.items.length);
    for (const item of copy.work.items) {
      expect(screen.getByRole("heading", { level: 3, name: item.title })).toBeInTheDocument();
    }
  });
});

describe("ReviewsSection", () => {
  it("shows each review with the owner's reply", () => {
    render(<ReviewsSection />);
    const cards = screen.getAllByRole("listitem");
    expect(cards).toHaveLength(copy.reviews.items.length);
    copy.reviews.items.forEach((item, index) => {
      expect(cards[index]).toHaveTextContent(item.text);
      expect(cards[index]).toHaveTextContent(item.reply);
    });
  });

  it("includes a review that is not five stars", () => {
    // A feed of nothing but five-star reviews is the thing customers disbelieve,
    // and answering a bad one in public is the service being sold.
    expect(copy.reviews.items.some((item) => item.stars <= 3)).toBe(true);
    render(<ReviewsSection />);
    expect(screen.getByText(copy.reviews.starsLabel(2))).toHaveClass("sr-only");
  });

  it("states the review policy", () => {
    render(<ReviewsSection />);
    expect(screen.getByText(copy.reviews.policy)).toBeInTheDocument();
  });
});

describe("StepsSection", () => {
  it("numbers the steps and ends on the approval note", () => {
    render(<StepsSection />);
    const steps = screen.getAllByRole("listitem");
    expect(steps).toHaveLength(copy.steps.items.length);
    expect(steps[0]).toHaveTextContent("1");
    expect(screen.getByText(copy.steps.note)).toBeInTheDocument();
  });

  it("opens the route with a captioned photo of the thing it leads to", () => {
    render(<StepsSection />);
    expect(screen.getByRole("img", { name: copy.steps.photo.alt })).toHaveAttribute(
      "src",
      expect.stringContaining("seo-shopfront"),
    );
    expect(screen.getByText(copy.steps.photo.caption)).toBeInTheDocument();
  });
});

describe("OwnershipStrip", () => {
  it("states the three ownership facts", () => {
    render(<OwnershipStrip />);
    const items = screen.getAllByRole("listitem");
    expect(items).toHaveLength(copy.ownership.items.length);
    copy.ownership.items.forEach((item, index) => {
      expect(within(items[index]!).getByText(item.title)).toBeInTheDocument();
      expect(items[index]).toHaveTextContent(item.text);
    });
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
