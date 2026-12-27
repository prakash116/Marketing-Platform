import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { featuresIndexCopy as copy } from "./copy";
import { FeatureRows, FeaturesIndexHero, MonthStrip, featuresIndexJsonLd } from "./features-index";

describe("features index", () => {
  it("lists six distinct pages, each with its own route", () => {
    const hrefs = copy.features.map((f) => f.href);
    expect(new Set(hrefs).size).toBe(6);
    expect(hrefs).toContain("/features/whatsapp");
    expect(hrefs).toContain("/creators");
  });

  it("the hero's jump board points at every row", () => {
    render(<FeaturesIndexHero />);
    const nav = screen.getByRole("navigation", { name: copy.hero.jumpLabel });
    const links = within(nav).getAllByRole("link");
    expect(links.map((a) => a.getAttribute("href"))).toEqual(
      copy.features.map((f) => `#feature-${f.id}`),
    );
  });

  it("every row is an article with its photo, three runs and the page link", () => {
    const { container } = render(<FeatureRows />);
    const articles = container.querySelectorAll("article");
    expect(articles).toHaveLength(6);
    copy.features.forEach((f, i) => {
      const row = within(articles[i] as HTMLElement);
      expect(row.getByRole("img", { name: f.image.alt })).toBeInTheDocument();
      expect(row.getByRole("link", { name: new RegExp(copy.rowLabels.open) })).toHaveAttribute(
        "href",
        f.href,
      );
      f.runs.forEach((r) => expect(row.getByText(r)).toBeInTheDocument());
    });
    expect(container.querySelector("#feature-reports")).not.toBeNull();
  });

  it("the month strip is labelled as a sample", () => {
    render(<MonthStrip />);
    expect(screen.getByText(copy.month.sampleBadge)).toBeInTheDocument();
    expect(screen.getAllByText(copy.month.subtitle).length).toBeGreaterThan(0);
  });

  it("ships an ItemList of the six pages", () => {
    const ld = featuresIndexJsonLd("https://example.test");
    expect(ld.mainEntity.itemListElement).toHaveLength(6);
    expect(ld.mainEntity.itemListElement[0]?.url).toBe("https://example.test/features/whatsapp");
  });
});
