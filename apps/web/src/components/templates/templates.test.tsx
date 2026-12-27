import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { TEMPLATES, templatesCopy as copy } from "./copy";
import { TemplateGallery, blanksOf, filterTemplates } from "./template-gallery";

describe("templates", () => {
  it("has unique ids, a blank in every body and every channel and trade covered", () => {
    expect(new Set(TEMPLATES.map((t) => t.id)).size).toBe(TEMPLATES.length);
    for (const t of TEMPLATES) expect(blanksOf(t.body).length).toBeGreaterThan(0);
    for (const c of Object.keys(copy.channels))
      expect(TEMPLATES.some((t) => t.channel === c)).toBe(true);
    for (const i of ["restaurants", "salons", "retail", "clinics", "gyms", "coaching"])
      expect(TEMPLATES.some((t) => t.industry === i)).toBe(true);
  });

  it("filters by channel and trade, keeping 'any business' templates", () => {
    const clinicReviews = filterTemplates("review", "clinics");
    expect(clinicReviews.every((t) => t.channel === "review")).toBe(true);
    expect(clinicReviews.some((t) => t.industry === "any")).toBe(true);
    expect(clinicReviews.some((t) => t.industry === "clinics")).toBe(true);
  });

  it("shows every card, narrows with the chips and announces the count", () => {
    const { container } = render(<TemplateGallery />);
    expect(container.querySelectorAll("article")).toHaveLength(TEMPLATES.length);
    fireEvent.click(screen.getByRole("button", { name: copy.channels.ad.label }));
    expect(container.querySelectorAll("article")).toHaveLength(
      TEMPLATES.filter((t) => t.channel === "ad").length,
    );
    expect(
      screen.getByText(copy.hero.count(TEMPLATES.filter((t) => t.channel === "ad").length)),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: copy.filters.clear }));
    expect(container.querySelectorAll("article")).toHaveLength(TEMPLATES.length);
  });

  it("copies the raw text with the blanks intact", async () => {
    const writeText = vi.fn(() => Promise.resolve());
    Object.assign(navigator, { clipboard: { writeText } });
    render(<TemplateGallery />);
    const first = TEMPLATES[0]!;
    fireEvent.click(screen.getByRole("button", { name: `${copy.card.copy}: ${first.title}` }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith(first.body));
    expect(
      await screen.findByRole("button", { name: `${copy.card.copied}: ${first.title}` }),
    ).toBeInTheDocument();
  });
});
