import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { reportsJsonLd } from "@/app/(marketing)/features/reports/seo";

import { reportsCopy as copy } from "./copy";
import { ReportSheet } from "./report-sheet";
import { ReportsHero } from "./reports-hero";
import {
  AnatomySection,
  CadenceSection,
  OwnershipStrip,
  ReportsFaqSection,
  SourcesSection,
} from "./reports-sections";

describe("ReportsHero", () => {
  it("leads with one primary CTA that records where the visitor came from", () => {
    render(<ReportsHero />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(copy.hero.title);
    expect(screen.getByRole("link", { name: copy.hero.primary })).toHaveAttribute(
      "href",
      "/signup?ref=reports",
    );
    // The secondary is an in-page jump, so it must point at a heading this page renders.
    expect(screen.getByRole("link", { name: copy.hero.secondary })).toHaveAttribute(
      "href",
      "#reports-anatomy-title",
    );
  });

  it("promises traceable numbers and bad months on the way in", () => {
    render(<ReportsHero />);
    for (const item of copy.hero.assurances) expect(screen.getByText(item)).toBeInTheDocument();
  });
});

describe("ReportSheet", () => {
  it("shows every line of the sample month with its value and its change", () => {
    render(<ReportSheet />);
    const figure = screen.getByRole("figure", { name: copy.sheet.label });
    for (const row of copy.sheet.rows) {
      expect(figure).toHaveTextContent(row.label);
      expect(figure).toHaveTextContent(row.value);
      expect(figure).toHaveTextContent(row.change);
    }
  });

  it("says twice over that the numbers are invented", () => {
    render(<ReportSheet />);
    // A reader must not be able to mistake the sheet for a result we are promising:
    // the badge says it at a glance, the caption says it in words.
    expect(screen.getByText(copy.sheet.sampleBadge)).toBeInTheDocument();
    expect(screen.getByText(copy.sheet.footnote)).toBeInTheDocument();
  });

  it("includes a line that went the wrong way", () => {
    // The page's whole claim is that it reports drops. The sample has to have one.
    const bad = copy.sheet.rows.filter((row) => row.tone === "bad");
    expect(bad.length).toBeGreaterThan(0);
  });

  it("draws the weekly bars from the counts, tallest at full height", () => {
    const { container } = render(<ReportSheet />);
    const tallest = Math.max(...copy.sheet.chart.map((bar) => bar.value));
    const bars = container.querySelectorAll<HTMLElement>("[style*='height']");
    expect(bars).toHaveLength(copy.sheet.chart.length);
    copy.sheet.chart.forEach((bar, index) => {
      expect(bars[index]?.style.height).toBe(`${Math.round((bar.value / tallest) * 100)}%`);
    });
  });
});

describe("AnatomySection", () => {
  it("lists the five parts of the report in order", () => {
    render(<AnatomySection />);
    const items = screen.getAllByRole("listitem");
    expect(items).toHaveLength(copy.anatomy.items.length);
    copy.anatomy.items.forEach((item, index) => {
      expect(within(items[index]!).getByText(item.title)).toBeInTheDocument();
      expect(items[index]).toHaveTextContent(item.text);
    });
  });

  it("pairs the contents list with a captioned photo", () => {
    render(<AnatomySection />);
    expect(screen.getByRole("img", { name: copy.anatomy.photo.alt })).toHaveAttribute(
      "src",
      expect.stringContaining("reports-read"),
    );
    expect(screen.getByText(copy.anatomy.photo.caption)).toBeInTheDocument();
  });

  it("keeps what did not work as a section of the report, not a footnote", () => {
    render(<AnatomySection />);
    const items = screen.getAllByRole("listitem");
    const last = copy.anatomy.items[copy.anatomy.items.length - 1]!;
    expect(items[items.length - 1]).toHaveTextContent(last.title);
  });
});

describe("SourcesSection", () => {
  it("traces every channel to an account the business can open itself", () => {
    render(<SourcesSection />);
    const rows = screen.getAllByRole("row").slice(1); // drop the header row
    expect(rows).toHaveLength(copy.sources.rows.length);
    copy.sources.rows.forEach((row, index) => {
      expect(rows[index]).toHaveTextContent(row.channel);
      expect(rows[index]).toHaveTextContent(row.counts);
      expect(rows[index]).toHaveTextContent(row.where);
    });
  });

  it("offers to correct the report rather than the account", () => {
    render(<SourcesSection />);
    expect(screen.getByText(copy.sources.note)).toBeInTheDocument();
  });
});

describe("CadenceSection", () => {
  it("puts the monthly report last, after the weekly note", () => {
    render(<CadenceSection />);
    const items = screen.getAllByRole("listitem");
    expect(items).toHaveLength(copy.cadence.items.length);
    copy.cadence.items.forEach((item, index) => {
      expect(items[index]).toHaveTextContent(item.when);
      expect(within(items[index]!).getByText(item.title)).toBeInTheDocument();
    });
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

describe("ReportsFaqSection", () => {
  it("renders every question as a closed details element", () => {
    const { container } = render(<ReportsFaqSection />);
    const items = container.querySelectorAll("details");
    expect(items).toHaveLength(copy.faq.items.length);
    for (const item of items) expect(item.open).toBe(false);
    for (const { q } of copy.faq.items) expect(screen.getByText(q)).toBeInTheDocument();
  });

  it("answers the cherry-picking question with something checkable", () => {
    render(<ReportsFaqSection />);
    // The answer has to point at the customer's own accounts, not at our word.
    expect(screen.getByText(/every line names the account it was read from/)).toBeInTheDocument();
    expect(screen.getByText(/in the same type size as a good month/)).toBeInTheDocument();
  });
});

describe("reportsJsonLd", () => {
  it("describes a Service, a WebPage and the FAQ with the same questions as the page", () => {
    const graph = reportsJsonLd();
    const byType = (type: string) =>
      graph.find((entry) => entry["@type"] === type) as Record<string, unknown> | undefined;

    expect(byType("Service")?.serviceType).toBe("Marketing performance reporting");
    expect(byType("WebPage")?.url).toMatch(/\/features\/reports$/);

    const faq = byType("FAQPage")?.mainEntity as { name: string }[];
    expect(faq.map((entry) => entry.name)).toEqual(copy.faq.items.map((item) => item.q));
  });
});
