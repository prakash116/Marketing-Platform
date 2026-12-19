import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { landingCopy } from "@/app/(marketing)/copy";

import { nextStepIndex, WorkflowSteps } from "./workflow-steps";

const steps = [...landingCopy.workflow.steps];
const panels = steps.map((step) => <p key={step.key}>{`mock ${step.key}`}</p>);

describe("nextStepIndex", () => {
  it("wraps arrows and jumps with Home/End", () => {
    expect(nextStepIndex("ArrowRight", 4, 5)).toBe(0);
    expect(nextStepIndex("ArrowLeft", 0, 5)).toBe(4);
    expect(nextStepIndex("ArrowDown", 1, 5)).toBe(2);
    expect(nextStepIndex("Home", 3, 5)).toBe(0);
    expect(nextStepIndex("End", 0, 5)).toBe(4);
    expect(nextStepIndex("Enter", 2, 5)).toBe(2);
  });
});

describe("WorkflowSteps", () => {
  it("renders tabs with the first selected and its panel visible", () => {
    render(<WorkflowSteps steps={steps} panels={panels} />);
    const tabs = screen.getAllByRole("tab");
    expect(tabs).toHaveLength(5);
    expect(tabs[0]).toHaveAttribute("aria-selected", "true");
    expect(tabs[1]).toHaveAttribute("aria-selected", "false");
    expect(tabs[1]).toHaveAttribute("tabindex", "-1");
    expect(screen.getByRole("tabpanel")).toHaveTextContent("mock find");
    expect(screen.getByRole("tabpanel")).toHaveAccessibleName(steps[0]!.tab);
  });

  it("moves with arrow keys and focuses the new tab", () => {
    render(<WorkflowSteps steps={steps} panels={panels} />);
    const tabs = screen.getAllByRole("tab");
    tabs[0]!.focus();
    fireEvent.keyDown(document.activeElement!, { key: "ArrowRight" });
    expect(tabs[1]).toHaveAttribute("aria-selected", "true");
    expect(document.activeElement).toBe(tabs[1]);
    expect(screen.getByRole("tabpanel")).toHaveTextContent("mock brief");
    fireEvent.keyDown(document.activeElement!, { key: "End" });
    expect(tabs[4]).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tabpanel")).toHaveTextContent("mock deliver");
    fireEvent.keyDown(document.activeElement!, { key: "ArrowRight" });
    expect(tabs[0]).toHaveAttribute("aria-selected", "true");
  });

  it("selects a step on click", () => {
    render(<WorkflowSteps steps={steps} panels={panels} />);
    fireEvent.click(screen.getByRole("tab", { name: /Pay by UPI/ }));
    expect(screen.getByRole("tabpanel")).toHaveTextContent("mock pay");
    expect(screen.getByText(landingCopy.workflow.steps[3].title)).toBeInTheDocument();
  });
});
