import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { SectionList } from "./section-list";

import type { PortfolioSection } from "@aurevia/shared";

const sections: PortfolioSection[] = [
  { key: "about", visible: true },
  { key: "work", visible: true },
  { key: "rates", visible: true },
];

describe("SectionList", () => {
  it("moves a section with the arrow buttons and reports the full new list", async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(
      <SectionList sections={sections} selected={null} onSelect={vi.fn()} onChange={onChange} />,
    );

    await user.click(screen.getByRole("button", { name: "Move Work up" }));
    expect(onChange).toHaveBeenCalledWith([
      { key: "work", visible: true },
      { key: "about", visible: true },
      { key: "rates", visible: true },
    ]);
    expect(screen.getByRole("button", { name: "Move About up" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Move Rates down" })).toBeDisabled();
  });

  it("toggles visibility, but rates has no switch at all", async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(
      <SectionList sections={sections} selected={null} onSelect={vi.fn()} onChange={onChange} />,
    );

    await user.click(screen.getByRole("switch", { name: "Show Work on the public page" }));
    expect(onChange).toHaveBeenCalledWith([
      { key: "about", visible: true },
      { key: "work", visible: false },
      { key: "rates", visible: true },
    ]);
    expect(
      screen.queryByRole("switch", { name: "Show Rates on the public page" }),
    ).not.toBeInTheDocument();
    expect(screen.getByText("Always shown")).toBeInTheDocument();
  });

  it("selecting a section calls onSelect", async () => {
    const onSelect = vi.fn();
    const user = userEvent.setup();
    render(
      <SectionList sections={sections} selected="about" onSelect={onSelect} onChange={vi.fn()} />,
    );
    await user.click(screen.getByRole("button", { name: "Work" }));
    expect(onSelect).toHaveBeenCalledWith("work");
  });
});
