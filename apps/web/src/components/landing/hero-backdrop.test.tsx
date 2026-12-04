import { render } from "@testing-library/react";
import { beforeAll, describe, expect, it } from "vitest";

import { HeroBackdrop } from "./hero-backdrop";

let reduced = false;
beforeAll(() => {
  window.matchMedia = ((query: string) => ({
    matches: query.includes("reduce") ? reduced : query.includes("hover"),
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  })) as unknown as typeof window.matchMedia;
});

describe("HeroBackdrop", () => {
  it("is decorative and lights the active slide's glow only", () => {
    const { container, rerender } = render(<HeroBackdrop active={0} />);
    const root = container.firstElementChild;
    expect(root).toHaveAttribute("aria-hidden", "true");

    const glows = () => [...container.querySelectorAll(".blur-3xl")];
    expect(glows().filter((glow) => glow.classList.contains("opacity-100"))).toHaveLength(1);
    expect(glows()[0]).toHaveClass("opacity-100");

    rerender(<HeroBackdrop active={2} />);
    expect(glows()[2]).toHaveClass("opacity-100");
    expect(glows()[0]).toHaveClass("opacity-0");
  });

  it("follows the mouse through a CSS variable", () => {
    const { container } = render(<HeroBackdrop active={0} />);
    const root = container.firstElementChild as HTMLElement;
    window.dispatchEvent(
      Object.assign(new MouseEvent("pointermove", { clientX: window.innerWidth }), {
        pointerType: "mouse",
      }),
    );
    return new Promise<void>((resolve) => {
      requestAnimationFrame(() => {
        expect(root.style.getPropertyValue("--px")).toBe("1.000");
        resolve();
      });
    });
  });

  it("freezes the lanterns under reduced motion", () => {
    reduced = true;
    const { container } = render(<HeroBackdrop active={0} />);
    expect(container.querySelector(".animate-sway")).toBeNull();
    reduced = false;
  });
});
