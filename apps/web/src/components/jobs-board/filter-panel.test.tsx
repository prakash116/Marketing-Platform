import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { JobBoardFilters } from "@/lib/job-board-params";

import { jobsBoardCopy } from "./copy";
import { JobFilterPanel } from "./filter-panel";

import type { LookupsResponse } from "@aurevia/shared";

const copy = jobsBoardCopy.filter;

const lookups = {
  cities: [{ id: "c1", name: "Jaipur", state: "Rajasthan" }],
  categories: [{ id: "cat1", name: "Food" }],
  creatorTypes: [{ id: "t1", name: "Chef" }],
  languages: [],
  platforms: [],
  deliverables: [{ value: "INSTA_REEL", label: "Instagram reel" }],
} as unknown as LookupsResponse;

const base: JobBoardFilters = { remote: false, sort: "newest" };

describe("JobFilterPanel", () => {
  it("renders every group, with the city select disabled while remote is on", () => {
    render(
      <JobFilterPanel
        filters={{ ...base, remote: true, postedWithin: "7d", budgetMin: 500 }}
        lookups={lookups}
        onChange={vi.fn()}
      />,
    );
    expect(screen.getByRole("combobox", { name: copy.location })).toBeDisabled();
    expect(screen.getByRole("checkbox", { name: copy.remoteOnly })).toBeChecked();
    expect(screen.getByRole("button", { name: copy.postedWithin["7d"] })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("button", { name: copy.postedAny })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    expect(screen.getByLabelText(copy.budgetMin)).toHaveValue("500");
    expect(screen.getByLabelText(copy.budgetMax)).toHaveValue("");
  });

  it("reports remote, posted-within and committed budget changes", () => {
    const onChange = vi.fn();
    render(<JobFilterPanel filters={base} lookups={undefined} onChange={onChange} />);

    fireEvent.click(screen.getByRole("checkbox", { name: copy.remoteOnly }));
    expect(onChange).toHaveBeenLastCalledWith({ remote: true, cityId: undefined });

    fireEvent.click(screen.getByRole("button", { name: copy.postedWithin["24h"] }));
    expect(onChange).toHaveBeenLastCalledWith({ postedWithin: "24h" });
    fireEvent.click(screen.getByRole("button", { name: copy.postedAny }));
    expect(onChange).toHaveBeenLastCalledWith({ postedWithin: undefined });

    const min = screen.getByLabelText(copy.budgetMin);
    fireEvent.change(min, { target: { value: "1,2a34" } });
    expect(onChange).not.toHaveBeenCalledWith(expect.objectContaining({ budgetMin: 1234 }));
    fireEvent.keyDown(min, { key: "Enter" });
    expect(onChange).toHaveBeenLastCalledWith({ budgetMin: 1234 });

    const calls = onChange.mock.calls.length;
    const max = screen.getByLabelText(copy.budgetMax);
    fireEvent.change(max, { target: { value: "" } });
    fireEvent.blur(max);
    expect(onChange).toHaveBeenCalledTimes(calls);
  });

  it("shows a cleared budget when the committed value changes from outside", () => {
    const { rerender } = render(
      <JobFilterPanel filters={{ ...base, budgetMax: 900 }} lookups={lookups} onChange={vi.fn()} />,
    );
    expect(screen.getByLabelText(copy.budgetMax)).toHaveValue("900");
    rerender(<JobFilterPanel filters={base} lookups={lookups} onChange={vi.fn()} />);
    expect(screen.getByLabelText(copy.budgetMax)).toHaveValue("");
  });
});
