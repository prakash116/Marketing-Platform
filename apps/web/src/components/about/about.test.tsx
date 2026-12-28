import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { aboutJsonLd } from "@/app/(marketing)/about/seo";

import { AboutHero, aboutStatTiles } from "./about-hero";
import { AudiencesSection, PrinciplesSection, ValuesSection, WhySection } from "./about-sections";
import { aboutCopy as copy } from "./copy";

const stats = {
  creators: 120,
  businesses: 45,
  jobsPosted: 300,
  paidOutPaise: 99_999_900,
  asOf: "2026-12-28T09:00:00.000Z",
};

describe("AboutHero", () => {
  it("shows the three public counts and never the money", () => {
    render(<AboutHero stats={stats} />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(copy.hero.title);
    const aside = screen.getByRole("complementary", { name: copy.hero.statsLabel });
    expect(aside).toHaveTextContent("120");
    expect(aside).toHaveTextContent("45");
    expect(aside).toHaveTextContent("300");
    expect(aside).not.toHaveTextContent("₹");
    expect(screen.getByRole("link", { name: copy.hero.primary })).toHaveAttribute(
      "href",
      "/creators",
    );
    expect(screen.getByRole("link", { name: copy.hero.secondary })).toHaveAttribute(
      "href",
      "/jobs",
    );
  });

  it("hides the stats card when the endpoint did not answer or every count is zero", () => {
    const { rerender } = render(<AboutHero stats={null} />);
    expect(screen.queryByRole("complementary")).not.toBeInTheDocument();
    rerender(<AboutHero stats={{ ...stats, creators: 0, businesses: 0, jobsPosted: 0 }} />);
    expect(screen.queryByRole("complementary")).not.toBeInTheDocument();
    expect(aboutStatTiles(stats).map((t) => t.key)).toEqual([
      "creators",
      "businesses",
      "jobsPosted",
    ]);
  });
});

describe("about sections", () => {
  it("shows the street and the team photographs with their captions", () => {
    render(
      <>
        <WhySection />
        <PrinciplesSection />
      </>,
    );
    expect(
      decodeURIComponent(
        screen.getByRole("img", { name: copy.why.photo.alt }).getAttribute("src") ?? "",
      ),
    ).toContain("about/street");
    expect(screen.getByText(copy.why.photo.caption)).toBeInTheDocument();
    expect(screen.getByRole("img", { name: copy.principles.photo.alt })).toBeInTheDocument();
    expect(screen.getByText(copy.principles.photo.caption)).toBeInTheDocument();
  });

  it("render every value, shift and audience from copy with real links", () => {
    render(
      <>
        <WhySection />
        <ValuesSection />
        <AudiencesSection />
      </>,
    );
    for (const value of copy.values.items) {
      expect(screen.getByRole("heading", { level: 3, name: value.title })).toBeInTheDocument();
    }
    for (const shift of copy.why.shifts) {
      expect(screen.getByText(shift.after)).toBeInTheDocument();
    }
    for (const audience of copy.audiences.items) {
      expect(screen.getByRole("link", { name: audience.cta })).toHaveAttribute(
        "href",
        audience.href,
      );
    }
  });
});

describe("aboutJsonLd", () => {
  it("is an AboutPage about the organization", () => {
    const ld = aboutJsonLd();
    expect(ld["@type"]).toBe("AboutPage");
    expect(ld.url).toMatch(/\/about$/);
    expect(ld.about["@type"]).toBe("Organization");
  });
});
