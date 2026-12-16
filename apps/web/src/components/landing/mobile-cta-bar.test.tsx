import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { MobileCtaBar, shouldShowBar } from "./mobile-cta-bar";

const rect = (top: number) => ({ top }) as DOMRectReadOnly;

describe("shouldShowBar", () => {
  it("shows only once the sentinel has scrolled above the viewport", () => {
    expect(shouldShowBar({ isIntersecting: true, boundingClientRect: rect(10) })).toBe(false);
    expect(shouldShowBar({ isIntersecting: false, boundingClientRect: rect(400) })).toBe(false);
    expect(shouldShowBar({ isIntersecting: false, boundingClientRect: rect(-120) })).toBe(true);
  });
});

describe("MobileCtaBar", () => {
  it("starts hidden from assistive tech and keeps the link out of the tab order", () => {
    render(<MobileCtaBar />);
    const link = screen.getByText("Start free").closest("a");
    expect(link).toHaveAttribute("href", "/signup");
    expect(link).toHaveAttribute("tabindex", "-1");
    expect(link?.closest("[role=region]")).toHaveAttribute("aria-hidden", "true");
  });
});
