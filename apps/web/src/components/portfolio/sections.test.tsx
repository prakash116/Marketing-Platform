import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { PortfolioSections, SECTION_LABELS, sectionId } from "./sections";

import type { PublicCreatorProfile } from "@aurevia/shared";

const profile = { sections: ["work", "about", "rates"] } as PublicCreatorProfile;

describe("PortfolioSections", () => {
  it("renders registered sections in the saved order and skips unregistered ones", () => {
    render(
      <PortfolioSections
        profile={profile}
        registry={{
          about: () => <h2 id={`${sectionId("about")}-title`}>About</h2>,
          rates: () => <h2 id={`${sectionId("rates")}-title`}>Rates</h2>,
        }}
      />,
    );
    const headings = screen.getAllByRole("heading").map((h) => h.textContent);
    expect(headings).toEqual(["About", "Rates"]);
    expect(document.getElementById(sectionId("work"))).toBeNull();
    expect(document.getElementById(sectionId("about"))).toHaveAttribute("aria-labelledby");
  });

  it("has a label for every section key", () => {
    for (const key of [
      "about",
      "social",
      "work",
      "experience",
      "training",
      "rates",
      "reviews",
      "connections",
    ] as const) {
      expect(SECTION_LABELS[key]).toBeTruthy();
    }
  });
});
