import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { MotionProvider } from "./motion-provider";
import { Reveal } from "./reveal";

describe("Reveal", () => {
  it("renders its children inside a div that starts hidden", () => {
    render(
      <MotionProvider>
        <Reveal data-testid="reveal" className="block">
          <p>Hello</p>
        </Reveal>
      </MotionProvider>,
    );
    const el = screen.getByTestId("reveal");
    expect(el).toHaveTextContent("Hello");
    expect(el).toHaveClass("block");
    expect(el.style.opacity).toBe("0");
  });
});
