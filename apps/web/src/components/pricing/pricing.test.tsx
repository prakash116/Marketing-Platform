import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { pricingJsonLd } from "@/app/(marketing)/pricing/seo";

import { pricingCopy as copy } from "./copy";
import { parseRupees, PricingCalculator } from "./pricing-calculator";
import { PricingHero } from "./pricing-hero";
import { BandsSection, IncludedSection, PricingFaqSection, PricingPhoto } from "./pricing-sections";

const rates = {
  gstPercent: 18,
  platformFeePercent: 10,
  creatorCommissionPercent: 10,
  tdsPercent: 1,
};

describe("PricingHero", () => {
  it("illustrates the ₹10,000 example with the real breakdown at the given rates", () => {
    render(<PricingHero rates={rates} />);
    const aside = screen.getByRole("complementary", { name: copy.hero.flow.label });
    expect(aside).toHaveTextContent("₹10,000");
    expect(aside).toHaveTextContent("₹11,180");
    expect(aside).toHaveTextContent("₹8,900");
    expect(aside).toHaveTextContent(copy.hero.flow.business.fee(10));
    expect(aside).toHaveTextContent(copy.hero.flow.creator.tds(1));
  });
});

describe("PricingPhoto", () => {
  it("shows the counter photograph with its caption", () => {
    render(<PricingPhoto />);
    expect(
      decodeURIComponent(
        screen.getByRole("img", { name: copy.photo.alt }).getAttribute("src") ?? "",
      ),
    ).toContain(copy.photo.src);
    expect(screen.getByText(copy.photo.caption)).toBeInTheDocument();
  });
});

describe("PricingCalculator", () => {
  it("breaks ₹10,000 down the same way the API does", () => {
    render(<PricingCalculator rates={rates} />);
    fireEvent.change(screen.getByLabelText(copy.calculator.amountLabel), {
      target: { value: "10000" },
    });
    const business = screen.getByRole("heading", { name: copy.calculator.business.title })
      .parentElement!.parentElement!;
    expect(
      within(business).getByText(copy.calculator.business.total).nextSibling,
    ).toHaveTextContent("₹11,180");
    const creator = screen.getByRole("heading", { name: copy.calculator.creator.title })
      .parentElement!.parentElement!;
    expect(within(creator).getByText(copy.calculator.creator.net).nextSibling).toHaveTextContent(
      "₹8,900",
    );
  });

  it("presets set the amount and mark themselves pressed", () => {
    render(<PricingCalculator rates={rates} />);
    const preset = screen.getByRole("button", { name: "₹25,000" });
    fireEvent.click(preset);
    expect(preset).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByLabelText(copy.calculator.amountLabel)).toHaveValue("25000");
  });

  it("parses typed amounts defensively", () => {
    expect(parseRupees("")).toBe(0);
    expect(parseRupees("₹ 1,2a3")).toBe(123);
    expect(parseRupees("99999999999")).toBe(10_000_000);
  });
});

describe("pricing sections", () => {
  it("render both included cards, four bands and every FAQ question", () => {
    render(
      <>
        <IncludedSection />
        <BandsSection />
        <PricingFaqSection rates={rates} />
      </>,
    );
    expect(screen.getByRole("link", { name: copy.included.business.cta })).toHaveAttribute(
      "href",
      "/signup",
    );
    expect(screen.getAllByRole("link", { name: copy.bands.cta })).toHaveLength(4);
    for (const item of copy.faq.items) {
      expect(screen.getByText(item.q)).toBeInTheDocument();
    }
    expect(screen.getByText(copy.faq.facts.rows.fee(10)[0]).nextSibling).toHaveTextContent("10%");
    expect(screen.getByRole("link", { name: copy.faq.facts.calculator })).toHaveAttribute(
      "href",
      "#pricing-calc-title",
    );
  });

  it("emits a WebPage and a FAQPage", () => {
    const [page, faq] = pricingJsonLd();
    expect(page?.["@type"]).toBe("WebPage");
    expect(faq?.["@type"]).toBe("FAQPage");
  });
});
