import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { CreatorSearchFilters } from "@/lib/creator-search-params";

import { ActiveFilters } from "./active-filters";
import { creatorSearchCopy as copy } from "./copy";

import type { LookupsResponse } from "@aurevia/shared";

const lookups = {
  cities: [{ id: "c1", name: "Jaipur", state: "Rajasthan" }],
  categories: [{ id: "cat1", name: "Food" }],
  creatorTypes: [{ id: "t1", name: "Chef" }],
  languages: [{ code: "hi", label: "Hindi" }],
  platforms: [{ value: "INSTAGRAM", label: "Instagram" }],
  deliverables: [],
} as unknown as LookupsResponse;

const none: CreatorSearchFilters = { languages: [], verifiedOnly: false, sort: "relevant" };

const all: CreatorSearchFilters = {
  ...none,
  cityId: "c1",
  categoryId: "cat1",
  creatorTypeId: "missing",
  platform: "INSTAGRAM",
  followersMin: 10_000,
  followersMax: 100_000,
  priceMin: 500,
  languages: ["hi", "ta"],
  availability: "OPEN",
  verifiedOnly: true,
};

describe("ActiveFilters", () => {
  it("renders nothing when no filter is set", () => {
    const { container } = render(
      <ActiveFilters filters={none} lookups={lookups} onChange={vi.fn()} onClearAll={vi.fn()} />,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("shows one removable chip per filter, resolving names from lookups", () => {
    const onChange = vi.fn();
    const onClearAll = vi.fn();
    render(
      <ActiveFilters filters={all} lookups={lookups} onChange={onChange} onClearAll={onClearAll} />,
    );
    const names = screen.getAllByRole("button").map((b) => b.getAttribute("aria-label"));
    expect(names).toEqual([
      copy.removeFilter("Jaipur"),
      copy.removeFilter("Food"),
      copy.removeFilter("…"),
      copy.removeFilter("Instagram"),
      copy.removeFilter(copy.chipFollowers(copy.followerBuckets.micro)),
      copy.removeFilter(copy.chipPriceRange(500, undefined)),
      copy.removeFilter("Hindi"),
      copy.removeFilter("ta"),
      copy.removeFilter(copy.availabilityOptions.OPEN),
      copy.removeFilter(copy.chipVerified),
      null,
    ]);

    fireEvent.click(screen.getByRole("button", { name: copy.removeFilter("Hindi") }));
    expect(onChange).toHaveBeenLastCalledWith({ ...all, languages: ["ta"] });
    fireEvent.click(screen.getByRole("button", { name: copy.removeFilter("Jaipur") }));
    expect(onChange).toHaveBeenLastCalledWith({ ...all, cityId: undefined });
    fireEvent.click(screen.getByRole("button", { name: copy.removeFilter(copy.chipVerified) }));
    expect(onChange).toHaveBeenLastCalledWith({ ...all, verifiedOnly: false });
    fireEvent.click(screen.getByRole("button", { name: copy.clearAll }));
    expect(onClearAll).toHaveBeenCalled();
  });

  it("falls back to raw ids and a numeric range without lookups or a bucket", () => {
    render(
      <ActiveFilters
        filters={{ ...none, platform: "YOUTUBE", followersMin: 1234, priceMax: 900 }}
        lookups={undefined}
        onChange={vi.fn()}
        onClearAll={vi.fn()}
      />,
    );
    expect(screen.getByRole("button", { name: copy.removeFilter("YOUTUBE") })).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: copy.removeFilter(copy.chipFollowerRange(1234, undefined)),
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: copy.removeFilter(copy.chipPriceRange(undefined, 900)) }),
    ).toBeInTheDocument();
  });
});
