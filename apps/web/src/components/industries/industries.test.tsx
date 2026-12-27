import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { industryJsonLd } from "@/app/(marketing)/industries/[industry]/seo";

import { IndustryArtefact } from "./artefacts";
import { type IndustryCopy, industriesCopy } from "./copy";
import { INDUSTRY_LAYOUTS, INDUSTRY_PALETTES, INDUSTRY_PHOTOS, INDUSTRY_SLUGS } from "./industries";
import { IndexPhoto, IndustriesGrid } from "./industries-index";
import { IndustryHero } from "./industry-hero";
import {
  HonestyStrip,
  IndustryBody,
  IndustryFaqSection,
  IndustryPhoto,
  OtherIndustries,
  PlaysSection,
  RhythmSection,
  WeekSection,
} from "./industry-sections";

describe("industry copy", () => {
  it("has a page for every slug in the header menu, each with a different serviceType", () => {
    const types = new Set(INDUSTRY_SLUGS.map((s) => industriesCopy.industries[s].serviceType));
    expect(types.size).toBe(INDUSTRY_SLUGS.length);
  });

  it("never promises a result and always says the numbers are invented", () => {
    for (const slug of INDUSTRY_SLUGS) {
      const text = JSON.stringify(industriesCopy.industries[slug]).toLowerCase();
      expect(text).not.toMatch(/guarantee/);
      expect(industriesCopy.industries[slug].honesty.items.length).toBeGreaterThanOrEqual(3);
    }
  });

  it("uses all three hero shells so the six pages do not open alike", () => {
    const shells = new Set(INDUSTRY_SLUGS.map((s) => INDUSTRY_PALETTES[s].hero));
    expect(shells).toEqual(new Set(["dark", "light", "band"]));
  });

  it("gives every page its own section order and its own renderers", () => {
    const orders = new Set(INDUSTRY_SLUGS.map((s) => INDUSTRY_LAYOUTS[s].order.join(">")));
    expect(orders.size).toBe(INDUSTRY_SLUGS.length);
    for (const key of ["week", "plays", "rhythm"] as const) {
      const used = new Set(INDUSTRY_SLUGS.map((s) => INDUSTRY_LAYOUTS[s][key]));
      expect(used.size, key).toBe(INDUSTRY_SLUGS.length);
    }
    for (const s of INDUSTRY_SLUGS) {
      expect(INDUSTRY_LAYOUTS[s].order).toContain(INDUSTRY_LAYOUTS[s].artefactIn);
      expect([...INDUSTRY_LAYOUTS[s].order].sort()).toEqual([
        "faq",
        "honesty",
        "others",
        "plays",
        "rhythm",
        "week",
      ]);
    }
  });
});

describe.each(INDUSTRY_SLUGS)("/industries/%s", (slug) => {
  const copy = industriesCopy.industries[slug];

  it("opens with one primary CTA that records the page, and a jump to the week", () => {
    render(<IndustryHero slug={slug} />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(copy.hero.title);
    expect(screen.getByRole("link", { name: copy.hero.primary })).toHaveAttribute(
      "href",
      `/signup?ref=industries-${slug}`,
    );
    expect(screen.getByRole("link", { name: copy.hero.secondary })).toHaveAttribute(
      "href",
      "#industry-week-title",
    );
    for (const item of copy.hero.assurances) expect(screen.getByText(item)).toBeInTheDocument();
  });

  it("shows its photograph with a caption, or no band at all until one lands", () => {
    const { container } = render(<IndustryPhoto slug={slug} />);
    const src = INDUSTRY_PHOTOS[slug];
    const { photo } = copy as IndustryCopy;
    if (src && photo) {
      expect(
        decodeURIComponent(screen.getByRole("img", { name: photo.alt }).getAttribute("src") ?? ""),
      ).toContain(src);
      expect(screen.getByText(photo.caption)).toBeInTheDocument();
    } else {
      expect(container).toBeEmptyDOMElement();
    }
  });

  it("labels its drawn artefact as a sample", () => {
    render(<IndustryArtefact slug={slug} />);
    const figure = screen.getByRole("figure");
    expect(within(figure).getByText(industriesCopy.shared.sampleBadge)).toBeInTheDocument();
    expect(within(figure).getByText(industriesCopy.shared.artefactNote)).toBeInTheDocument();
  });

  it("renders the week as five moments with a channel each", () => {
    const { container } = render(<WeekSection slug={slug} />);
    // Scope to the week itself: the artefact beside it has lists of its own.
    const body = within(container.querySelector("[data-reveal-group]") as HTMLElement);
    // The roster is a real table; every other shape marks each moment as a list item.
    if (INDUSTRY_LAYOUTS[slug].week === "roster") {
      expect(body.getAllByRole("row")).toHaveLength(copy.week.moments.length + 1);
    } else {
      expect(body.getAllByRole("listitem")).toHaveLength(copy.week.moments.length);
    }
    for (const m of copy.week.moments) expect(screen.getByText(m.what)).toBeInTheDocument();
  });

  it("shows four plays, each with its sample message", () => {
    render(<PlaysSection slug={slug} />);
    expect(screen.getAllByRole("article")).toHaveLength(copy.plays.items.length);
    for (const p of copy.plays.items) {
      expect(screen.getByText(p.sample, { exact: false })).toBeInTheDocument();
    }
  });

  it("renders every rhythm stage in order", () => {
    render(<RhythmSection slug={slug} />);
    const labels = screen.getAllByRole("listitem").map((li) => li.textContent);
    copy.rhythm.stages.forEach((s, i) => expect(labels[i]).toContain(s.label));
  });

  it("links the five feature pages it is built from", () => {
    render(<HonestyStrip slug={slug} />);
    for (const f of industriesCopy.shared.features) {
      expect(screen.getByRole("link", { name: f.label })).toHaveAttribute("href", f.href);
    }
  });

  it("answers every question and ships them as FAQPage structured data", () => {
    render(<IndustryFaqSection slug={slug} />);
    for (const item of copy.faq.items) expect(screen.getByText(item.q)).toBeInTheDocument();
    const ld = industryJsonLd(slug);
    const faq = ld.find((e) => e["@type"] === "FAQPage") as { mainEntity: unknown[] };
    expect(faq.mainEntity).toHaveLength(copy.faq.items.length);
    expect(ld[0]).toMatchObject({ "@type": "Service", serviceType: copy.serviceType });
  });

  it("renders its sections in the layout's order", () => {
    const { container } = render(<IndustryBody slug={slug} />);
    const ids = Array.from(container.querySelectorAll("section[aria-labelledby]")).map((s) =>
      s.getAttribute("aria-labelledby")?.replace("industry-", "").replace("-title", ""),
    );
    expect(ids).toEqual([...INDUSTRY_LAYOUTS[slug].order]);
  });

  it("links to the other five industries and not to itself", () => {
    render(<OtherIndustries current={slug} />);
    const hrefs = screen
      .getAllByRole("listitem")
      .map((li) => within(li).getByRole("link").getAttribute("href"));
    expect(hrefs).toHaveLength(INDUSTRY_SLUGS.length - 1);
    expect(hrefs).not.toContain(`/industries/${slug}`);
  });
});

describe("/industries", () => {
  it("lists all six pages as links", () => {
    render(<IndustriesGrid />);
    const links = screen
      .getAllByRole("link")
      .map((a) => a.getAttribute("href"))
      .filter((href) => href?.startsWith("/industries/"));
    expect(links).toEqual(INDUSTRY_SLUGS.map((s) => `/industries/${s}`));
  });
});

describe("IndexPhoto", () => {
  it("shows the six-trade flat-lay with its caption", () => {
    render(<IndexPhoto />);
    expect(screen.getByRole("img", { name: industriesCopy.index.photo.alt })).toBeInTheDocument();
    expect(screen.getByText(industriesCopy.index.photo.caption)).toBeInTheDocument();
  });
});
