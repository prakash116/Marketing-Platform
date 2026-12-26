import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { socialJsonLd } from "@/app/(marketing)/features/social/seo";

import { socialCopy as copy } from "./copy";
import { PostCalendar } from "./post-calendar";
import { SocialHero } from "./social-hero";
import {
  CropsSection,
  HandleSection,
  OwnershipSection,
  SocialFaqSection,
  StepsSection,
} from "./social-sections";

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

describe("PostCalendar", () => {
  it("draws a full month and names the festival it is planned around", () => {
    render(<PostCalendar />);
    const figure = screen.getByRole("figure", { name: copy.calendar.label });
    expect(figure).toHaveTextContent(copy.calendar.month);
    expect(figure).toHaveTextContent(copy.calendar.highlightLabel);
    expect(figure).toHaveTextContent(copy.calendar.footnote);
    for (const entry of copy.calendar.legend) expect(figure).toHaveTextContent(entry.channel);
  });

  it("leaves most of the month empty", () => {
    // A calendar with a post on every day is a calendar nobody believes, and it
    // contradicts the copy's own promise to leave quiet days quiet.
    expect(copy.calendar.plan.length).toBeLessThan(16);
  });
});

describe("CropsSection", () => {
  it("shows the same post at each of its three ratios", () => {
    render(<CropsSection />);
    const crops = screen.getAllByRole("listitem");
    expect(crops).toHaveLength(copy.crops.items.length);
    copy.crops.items.forEach((item, index) => {
      expect(crops[index]).toHaveTextContent(item.ratio);
      expect(crops[index]).toHaveTextContent(item.use);
      expect(crops[index]).toHaveTextContent(item.where);
    });
    expect(screen.getByText(copy.crops.caption)).toBeInTheDocument();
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

describe("OwnershipSection", () => {
  it("states that the pages belong to the business", () => {
    render(<OwnershipSection />);
    const items = screen.getAllByRole("listitem");
    expect(items).toHaveLength(copy.ownership.items.length);
    copy.ownership.items.forEach((item, index) => {
      expect(within(items[index]!).getByText(item.title)).toBeInTheDocument();
      expect(items[index]).toHaveTextContent(item.text);
    });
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
