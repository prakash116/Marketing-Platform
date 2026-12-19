import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Reveal } from "./reveal";
import { staggerDelays } from "./reveal-observer";

describe("Reveal", () => {
  it("renders a data-reveal div with the delay variable and no inline opacity", () => {
    render(
      <Reveal data-testid="reveal" className="block" delay={0.2}>
        <p>Hello</p>
      </Reveal>,
    );
    const el = screen.getByTestId("reveal");
    expect(el).toHaveTextContent("Hello");
    expect(el).toHaveClass("block");
    expect(el).toHaveAttribute("data-reveal", "up");
    expect(el.style.getPropertyValue("--reveal-delay")).toBe("0.2s");
    expect(el.style.opacity).toBe("");
  });

  it("renders a group that does not animate itself", () => {
    render(
      <Reveal group step={0.1} data-testid="group">
        <Reveal variant="scale">one</Reveal>
      </Reveal>,
    );
    const group = screen.getByTestId("group");
    expect(group).not.toHaveAttribute("data-reveal");
    expect(group).toHaveAttribute("data-reveal-step", "0.1");
    expect(screen.getByText("one")).toHaveAttribute("data-reveal", "scale");
  });
});

describe("staggerDelays", () => {
  it("spaces elements of the same group and leaves loose elements at zero", () => {
    const g1 = document.createElement("div");
    const g2 = document.createElement("div");
    const els = [1, 2, 3, 4, 5].map(() => document.createElement("div"));
    const groupOf = (el: HTMLElement) =>
      el === els[0] || el === els[1] || el === els[3] ? g1 : el === els[2] ? g2 : null;
    expect(staggerDelays(els, groupOf, (g) => (g === g1 ? 0.1 : 0.5))).toEqual([0, 0.1, 0, 0.2, 0]);
  });
});
