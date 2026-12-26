import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { socialJsonLd } from "@/app/(marketing)/features/social/seo";

import { socialCopy as copy } from "./copy";
import { PublishPreview } from "./publish-preview";
import { SocialHero } from "./social-hero";
import { HandleSection, OwnershipSection, SocialFaqSection, StepsSection } from "./social-sections";

describe("SocialHero", () => {
  it("leads with one primary CTA that records where the visitor came from", () => {
    render(<SocialHero />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(copy.hero.title);
    expect(screen.getByRole("link", { name: copy.hero.primary })).toHaveAttribute(
      "href",
      "/signup?ref=social",
    );
    // The secondary is an in-page jump, so it must point at a heading this page renders.
    expect(screen.getByRole("link", { name: copy.hero.secondary })).toHaveAttribute(
      "href",
      "#social-handle-title",
    );
  });

  it("shows every assurance pill", () => {
    render(<SocialHero />);
    for (const pill of copy.hero.pills) expect(screen.getByText(pill)).toBeInTheDocument();
  });
});

describe("PublishPreview", () => {
  it("shows the three crops and all four channels with their status", () => {
    render(<PublishPreview />);
    const aside = screen.getByRole("complementary", { name: copy.preview.label });
    for (const crop of copy.preview.crops) {
      expect(aside).toHaveTextContent(crop.ratio);
      expect(aside).toHaveTextContent(crop.use);
    }
    for (const channel of copy.preview.channels) {
      expect(aside).toHaveTextContent(channel.name);
      expect(aside).toHaveTextContent(channel.detail);
    }
    // Three go out now and one is still scheduled: that contrast is the point of the card.
    expect(within(aside).getAllByText("Published")).toHaveLength(3);
    expect(within(aside).getByText("6:30 pm")).toBeInTheDocument();
  });
});

describe("OwnershipSection", () => {
  it("states on three cards that the pages belong to the business", () => {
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

describe("HandleSection", () => {
  it("lists all six parts of the service under the id the hero links to", () => {
    render(<HandleSection />);
    expect(screen.getByRole("heading", { level: 2 })).toHaveAttribute("id", "social-handle-title");
    expect(screen.getAllByRole("listitem")).toHaveLength(6);
    for (const item of copy.handle.items) {
      expect(screen.getByRole("heading", { level: 3, name: item.title })).toBeInTheDocument();
    }
  });
});

describe("StepsSection", () => {
  it("numbers the steps and pairs them with a captioned photo", () => {
    render(<StepsSection />);
    const steps = screen.getAllByRole("listitem");
    expect(steps).toHaveLength(copy.steps.items.length);
    expect(steps[0]).toHaveTextContent("01");
    expect(screen.getByText(copy.steps.note)).toBeInTheDocument();
    expect(screen.getByRole("img", { name: copy.steps.photo.alt })).toHaveAttribute(
      "src",
      expect.stringContaining("hero-agencies-v2"),
    );
    expect(screen.getByText(copy.steps.photo.caption)).toBeInTheDocument();
  });
});

describe("SocialFaqSection", () => {
  it("renders every question as a closed details element", () => {
    const { container } = render(<SocialFaqSection />);
    const items = container.querySelectorAll("details");
    expect(items).toHaveLength(copy.faq.items.length);
    for (const item of items) expect(item.open).toBe(false);
    for (const { q } of copy.faq.items) expect(screen.getByText(q)).toBeInTheDocument();
  });
});

describe("socialJsonLd", () => {
  it("describes a Service, a WebPage and the FAQ with the same questions as the page", () => {
    const graph = socialJsonLd();
    const byType = (type: string) =>
      graph.find((entry) => entry["@type"] === type) as Record<string, unknown> | undefined;

    expect(byType("Service")?.serviceType).toBe("Social media management");
    expect(byType("WebPage")?.url).toMatch(/\/features\/social$/);

    const faq = byType("FAQPage")?.mainEntity as { name: string }[];
    expect(faq.map((entry) => entry.name)).toEqual(copy.faq.items.map((item) => item.q));
  });
});
