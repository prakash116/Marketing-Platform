import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { whatsappJsonLd } from "@/app/(marketing)/features/whatsapp/seo";

import { ChatPreview } from "./chat-preview";
import { whatsappCopy as copy } from "./copy";
import { WhatsappHero } from "./whatsapp-hero";
import {
  AutomateSection,
  OwnershipSection,
  StepsSection,
  WhatsappFaqSection,
} from "./whatsapp-sections";

describe("WhatsappHero", () => {
  it("leads with one primary CTA that records where the visitor came from", () => {
    render(<WhatsappHero />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(copy.hero.title);
    expect(screen.getByRole("link", { name: copy.hero.primary })).toHaveAttribute(
      "href",
      "/signup?ref=whatsapp",
    );
    // The secondary is an in-page jump, so it must point at a heading this page renders.
    expect(screen.getByRole("link", { name: copy.hero.secondary })).toHaveAttribute(
      "href",
      "#whatsapp-automate-title",
    );
  });

  it("shows every assurance pill", () => {
    render(<WhatsappHero />);
    for (const pill of copy.hero.pills) expect(screen.getByText(pill)).toBeInTheDocument();
  });
});

describe("ChatPreview", () => {
  it("labels the illustration and shows the three tap-able replies", () => {
    render(<ChatPreview />);
    const aside = screen.getByRole("complementary", { name: copy.preview.label });
    expect(aside).toHaveTextContent(copy.preview.incoming);
    expect(aside).toHaveTextContent(copy.preview.outgoingLead);
    for (const button of copy.preview.buttons) expect(aside).toHaveTextContent(button);
  });
});

describe("OwnershipSection", () => {
  it("states on three cards that the account belongs to the business", () => {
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

describe("AutomateSection", () => {
  it("lists all six capabilities under the id the hero links to", () => {
    render(<AutomateSection />);
    expect(screen.getByRole("heading", { level: 2 })).toHaveAttribute(
      "id",
      "whatsapp-automate-title",
    );
    const cards = screen.getAllByRole("article");
    expect(cards).toHaveLength(6);
    for (const item of copy.automate.items) {
      expect(screen.getByRole("heading", { level: 3, name: item.title })).toBeInTheDocument();
    }
  });

  it("shows each capability as the message it actually sends", () => {
    render(<AutomateSection />);
    const cards = screen.getAllByRole("article");
    copy.automate.items.forEach((item, index) => {
      expect(cards[index]).toHaveTextContent(item.outgoing);
      // Only some start with the customer writing in; the rest the business sends.
      if (item.incoming) expect(cards[index]).toHaveTextContent(item.incoming);
      for (const chip of item.chips ?? []) expect(cards[index]).toHaveTextContent(chip);
    });
  });

  it("keeps at least one capability that the business starts itself", () => {
    // OTP, campaigns and follow-ups are outbound: a page where every card begins
    // with a customer message would misrepresent half the product.
    expect(copy.automate.items.some((item) => item.incoming === null)).toBe(true);
  });
});

describe("StepsSection", () => {
  it("numbers the steps and keeps the note about Meta's review", () => {
    render(<StepsSection />);
    const steps = screen.getAllByRole("listitem");
    expect(steps).toHaveLength(copy.steps.items.length);
    expect(steps[0]).toHaveTextContent("01");
    expect(screen.getByText(copy.steps.note)).toBeInTheDocument();
  });

  it("pairs the steps with a captioned photo", () => {
    render(<StepsSection />);
    expect(screen.getByRole("img", { name: copy.steps.photo.alt })).toHaveAttribute(
      "src",
      expect.stringContaining("whatsapp-counter"),
    );
    expect(screen.getByText(copy.steps.photo.caption)).toBeInTheDocument();
  });
});

describe("WhatsappFaqSection", () => {
  it("renders every question as a closed details element", () => {
    const { container } = render(<WhatsappFaqSection />);
    const items = container.querySelectorAll("details");
    expect(items).toHaveLength(copy.faq.items.length);
    for (const item of items) expect(item.open).toBe(false);
    for (const { q } of copy.faq.items) expect(screen.getByText(q)).toBeInTheDocument();
  });
});

describe("whatsappJsonLd", () => {
  it("describes a Service, a WebPage and the FAQ with the same questions as the page", () => {
    const graph = whatsappJsonLd();
    const byType = (type: string) =>
      graph.find((entry) => entry["@type"] === type) as Record<string, unknown> | undefined;

    expect(byType("Service")?.serviceType).toBe("WhatsApp Business automation");
    expect(byType("WebPage")?.url).toMatch(/\/features\/whatsapp$/);

    const faq = byType("FAQPage")?.mainEntity as { name: string }[];
    expect(faq.map((entry) => entry.name)).toEqual(copy.faq.items.map((item) => item.q));
  });
});
