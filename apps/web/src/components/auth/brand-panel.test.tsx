import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { BrandPanel } from "./brand-panel";
import { brandPanel } from "./copy";

describe("BrandPanel", () => {
  it.each(["login", "signup"] as const)(
    "%s shows the photograph and no figures, prices or testimonials",
    (variant) => {
      const { container } = render(<BrandPanel variant={variant} />);
      const photo = brandPanel.photo[variant];
      expect(
        decodeURIComponent(screen.getByRole("img", { name: photo.alt }).getAttribute("src") ?? ""),
      ).toContain(photo.src);
      expect(screen.getByText(photo.caption)).toBeInTheDocument();
      // A panel that quotes a lift, a plan price or a customer count makes a promise nobody checked.
      expect(container.textContent).not.toMatch(/₹\s?\d|\d+\s?%|\d+×|Trusted by/);
    },
  );

  it("shows a different photograph on each screen", () => {
    expect(brandPanel.photo.login.src).not.toBe(brandPanel.photo.signup.src);
  });

  it("lists the sign-up points from copy", () => {
    render(<BrandPanel variant="signup" />);
    for (const point of brandPanel.signupPoints) {
      expect(screen.getByText(point)).toBeInTheDocument();
    }
  });
});
