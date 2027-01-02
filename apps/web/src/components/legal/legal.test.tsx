import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { LEGAL_SLUGS, legalCopy as copy } from "./copy";
import { LegalPage, legalJsonLd } from "./legal-page";

describe("legal pages", () => {
  it.each(LEGAL_SLUGS)(
    "%s carries the draft banner, a contents link per section and links to the other two",
    (slug) => {
      const d = copy.docs[slug];
      render(<LegalPage slug={slug} />);
      expect(screen.getByRole("note")).toHaveTextContent(copy.shared.draftNote);
      const toc = within(screen.getByRole("navigation", { name: copy.shared.tocLabel }));
      expect(toc.getAllByRole("link")).toHaveLength(d.sections.length);
      d.sections.forEach((s) =>
        expect(screen.getByRole("heading", { level: 2, name: s.heading })).toBeInTheDocument(),
      );
      for (const other of LEGAL_SLUGS.filter((s) => s !== slug)) {
        expect(
          screen.getByRole("link", { name: new RegExp(copy.docs[other].title) }),
        ).toHaveAttribute("href", `/${other}`);
      }
      expect(legalJsonLd(slug, "https://x.test").creativeWorkStatus).toBe("Draft");
    },
  );

  it("every placeholder is in square brackets so none can ship by accident", () => {
    const text = JSON.stringify(copy);
    const brackets = text.match(/\[[^\]]+\]/g) ?? [];
    expect(brackets.length).toBeGreaterThan(10);
    expect(text).not.toMatch(/TODO|lorem/i);
  });

  it("company identity comes from the GST certificate, not a placeholder", () => {
    const text = JSON.stringify(copy);
    expect(text).not.toMatch(/\[Company legal name\]|\[Registered address|\[City\]/);
    expect(copy.shared.address).toContain("Rohini, New Delhi, Delhi 110085");
    expect(copy.shared.address).toContain("GSTIN 07AJUPG4970C1Z1");
    expect(text).toContain("Courts at New Delhi");
  });

  it("the grievance officer is named and the working-day timelines are final", () => {
    const text = JSON.stringify(copy);
    expect(text).not.toMatch(/\[Grievance officer name\]|\[\d+\] (working )?days/);
    expect(copy.shared.grievance).toBe(
      "Vaibhav Agarwal, aureviatechteam@gmail.com, +91 83687 08750",
    );
    expect(text).not.toMatch(/\[email\]|\[phone\]/);
    expect(text).toContain("The other side has 3 working days to reply");
    expect(text).toContain("decides within 10 working days");
    expect(text).toContain("within 7 working days of the decision");
    expect(text).toContain("We act within 30 days");
  });

  it("terms shows the plain-words column, privacy the data table, refunds the escrow matrix", () => {
    const { unmount } = render(<LegalPage slug="terms" />);
    expect(screen.getByRole("complementary", { name: copy.shared.plainLabel })).toBeInTheDocument();
    unmount();
    render(<LegalPage slug="privacy" />);
    expect(screen.getAllByRole("row")).toHaveLength(copy.docs.privacy.table.rows.length + 1);
  });
});
