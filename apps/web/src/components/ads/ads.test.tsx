import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { adsJsonLd } from "@/app/(marketing)/features/ads/seo";

import { AdsHero } from "./ads-hero";
import {
  AdsFaqSection,
  OwnershipSection,
  PracticeSection,
  SetupSection,
  StepsSection,
} from "./ads-sections";
import { CampaignPreview } from "./campaign-preview";
import { adsCopy as copy } from "./copy";

describe("AdsHero", () => {
  it("leads with one primary CTA that records where the visitor came from", () => {
    render(<AdsHero />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(copy.hero.title);
    expect(screen.getByRole("link", { name: copy.hero.primary })).toHaveAttribute(
      "href",
      "/signup?ref=ads",
    );
    // The secondary is an in-page jump, so it must point at a heading this page renders.
    expect(screen.getByRole("link", { name: copy.hero.secondary })).toHaveAttribute(
      "href",
      "#ads-setup-title",
    );
  });

  it("shows every assurance pill", () => {
    render(<AdsHero />);
    for (const pill of copy.hero.pills) expect(screen.getByText(pill)).toBeInTheDocument();
  });
});

describe("CampaignPreview", () => {
  it("shows the setup checklist and the enquiry it produces", () => {
    render(<CampaignPreview />);
    const aside = screen.getByRole("complementary", { name: copy.preview.label });
    for (const row of copy.preview.rows) {
      expect(aside).toHaveTextContent(row.name);
      expect(aside).toHaveTextContent(row.detail);
    }
    expect(aside).toHaveTextContent(copy.preview.leadText);
  });

  it("promises no spend or result figures", () => {
    const { container } = render(<CampaignPreview />);
    // A card that invents "₹40 per lead" is a promise we cannot keep, so the
    // preview must stay free of currency and percentages.
    expect(container.textContent).not.toMatch(/[₹%]|Rs\.?\s?\d/);
  });
});

describe("OwnershipSection", () => {
  it("states on three cards that the account and the budget stay the customer's", () => {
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

describe("SetupSection", () => {
  it("lists all six parts of the setup under the id the hero links to", () => {
    render(<SetupSection />);
    expect(screen.getByRole("heading", { level: 2 })).toHaveAttribute("id", "ads-setup-title");
    expect(screen.getAllByRole("listitem")).toHaveLength(6);
    for (const item of copy.setup.items) {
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

  it("pairs the steps with a captioned photo of the setup call", () => {
    render(<StepsSection />);
    expect(screen.getByRole("img", { name: copy.steps.photo.alt })).toHaveAttribute(
      "src",
      expect.stringContaining("ads-setup"),
    );
    expect(screen.getByText(copy.steps.photo.caption)).toBeInTheDocument();
  });
});

describe("PracticeSection", () => {
  it("shows both photographs with their own alt text and caption", () => {
    render(<PracticeSection />);
    const cards = screen.getAllByRole("listitem");
    expect(cards).toHaveLength(copy.practice.items.length);
    copy.practice.items.forEach((item, index) => {
      // Each photo carries its own description: they are content, not decoration.
      expect(within(cards[index]!).getByRole("img", { name: item.alt })).toBeInTheDocument();
      expect(cards[index]).toHaveTextContent(item.title);
      expect(cards[index]).toHaveTextContent(item.text);
    });
  });

  it("gives the two cards different photographs", () => {
    render(<PracticeSection />);
    const sources = screen
      .getAllByRole("img")
      .map((img) => img.getAttribute("src") ?? "")
      .map((src) => src.replace(/^.*(ads-[a-z]+)\.webp.*$/, "$1"));
    expect(new Set(sources).size).toBe(sources.length);
  });
});

describe("AdsFaqSection", () => {
  it("renders every question as a closed details element", () => {
    const { container } = render(<AdsFaqSection />);
    const items = container.querySelectorAll("details");
    expect(items).toHaveLength(copy.faq.items.length);
    for (const item of items) expect(item.open).toBe(false);
    for (const { q } of copy.faq.items) expect(screen.getByText(q)).toBeInTheDocument();
  });
});

describe("adsJsonLd", () => {
  it("describes a Service, a WebPage and the FAQ with the same questions as the page", () => {
    const graph = adsJsonLd();
    const byType = (type: string) =>
      graph.find((entry) => entry["@type"] === type) as Record<string, unknown> | undefined;

    expect(byType("Service")?.serviceType).toBe("Online advertising management");
    expect(byType("WebPage")?.url).toMatch(/\/features\/ads$/);

    const faq = byType("FAQPage")?.mainEntity as { name: string }[];
    expect(faq.map((entry) => entry.name)).toEqual(copy.faq.items.map((item) => item.q));
  });
});
