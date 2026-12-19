import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { landingCopy } from "@/app/(marketing)/copy";

import { FaqSection, faqJsonLd } from "./faq-section";
import { PricingTeaser } from "./pricing-teaser";

describe("FaqSection", () => {
  it("renders every question as a native disclosure", () => {
    render(<FaqSection />);
    const groups = screen.getAllByRole("group");
    expect(groups).toHaveLength(landingCopy.faq.items.length);
    expect(screen.getByText(landingCopy.faq.items[0].q)).toBeInTheDocument();
  });

  it("builds FAQPage structured data from the same copy", () => {
    const json = faqJsonLd();
    expect(json["@type"]).toBe("FAQPage");
    expect(json.mainEntity).toHaveLength(6);
    expect(json.mainEntity[1]?.acceptedAnswer.text).toBe(landingCopy.faq.items[1].a);
  });
});

describe("PricingTeaser", () => {
  it("shows four tiers with one marked popular and a link to pricing", () => {
    render(<PricingTeaser />);
    expect(screen.getAllByRole("listitem")).toHaveLength(4);
    expect(screen.getAllByText(landingCopy.pricing.popular)).toHaveLength(1);
    expect(screen.getByRole("link", { name: /See full pricing/ })).toHaveAttribute(
      "href",
      "/pricing",
    );
  });
});
