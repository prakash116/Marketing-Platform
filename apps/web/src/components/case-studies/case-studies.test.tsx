import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { CaseIndexGrid, CaseStudyPage, caseIndexJsonLd, caseStudyJsonLd } from "./case-study";
import { CASE_SLUGS, caseStudiesCopy as copy, isCaseSlug } from "./copy";

describe("case studies", () => {
  it("knows its three slugs", () => {
    expect(CASE_SLUGS).toHaveLength(3);
    expect(isCaseSlug("sharma-sweets")).toBe(true);
    expect(isCaseSlug("real-client")).toBe(false);
  });

  it.each(CASE_SLUGS)(
    "%s says it is a worked example above the fold and labels every number",
    (slug) => {
      const s = copy.studies[slug];
      const { container } = render(<CaseStudyPage slug={slug} />);
      const header = container.querySelector("header") as HTMLElement;
      expect(within(header).getByText(copy.shared.exampleNote)).toBeInTheDocument();
      expect(within(header).getByText(copy.shared.exampleBadge)).toBeInTheDocument();
      const rows = container.querySelectorAll("tbody tr");
      expect(rows).toHaveLength(s.watch.length);
      rows.forEach((row) =>
        expect(within(row as HTMLElement).getByText(copy.shared.sampleBadge)).toBeInTheDocument(),
      );
      expect(screen.getAllByRole("listitem").length).toBeGreaterThanOrEqual(s.weeks.length);
      expect(screen.getByRole("link", { name: copy.shared.demoCta })).toHaveAttribute(
        "href",
        "/demo",
      );
    },
  );

  it("metadata and structured data never claim a client", () => {
    for (const slug of CASE_SLUGS) {
      expect(copy.studies[slug].metaTitle.toLowerCase()).toContain("worked example");
      expect(copy.studies[slug].metaDescription.toLowerCase()).toContain("made up");
      expect(caseStudyJsonLd(slug, "https://x.test").creativeWorkStatus).toBe(
        "Illustrative example",
      );
    }
    expect(caseIndexJsonLd("https://x.test").mainEntity.itemListElement).toHaveLength(3);
  });

  it("the index links to each example", () => {
    render(<CaseIndexGrid />);
    const links = screen.getAllByRole("link");
    expect(links.map((a) => a.getAttribute("href"))).toEqual(
      CASE_SLUGS.map((s) => `/case-studies/${s}`),
    );
    expect(screen.getAllByText(copy.shared.exampleBadge)).toHaveLength(3);
  });
});
