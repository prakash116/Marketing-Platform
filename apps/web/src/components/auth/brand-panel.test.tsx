import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { BrandPanel } from "./brand-panel";
import { brandPanel } from "./copy";

describe("BrandPanel", () => {
  it.each(["login", "signup"] as const)(
    "%s shows the photograph and no figures, prices or testimonials",
    (variant) => {
      const { container } = render(<BrandPanel variant={variant} />);
      expect(
        decodeURIComponent(
          screen.getByRole("img", { name: brandPanel.photo.alt }).getAttribute("src") ?? "",
        ),
      ).toContain("/images/auth/business.webp");
      expect(screen.getByText(brandPanel.photo.caption)).toBeInTheDocument();
      // A panel that quotes a lift, a plan price or a customer count makes a promise nobody checked.
      expect(container.textContent).not.toMatch(/₹\s?\d|\d+\s?%|\d+×|Trusted by/);
    },
  );

  it("lists the sign-up points from copy", () => {
    render(<BrandPanel variant="signup" />);
    for (const point of brandPanel.signupPoints) {
      expect(screen.getByText(point)).toBeInTheDocument();
    }
  });
});
