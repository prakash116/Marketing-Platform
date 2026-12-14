import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { businessPageCopy as copy } from "./copy";
import { bareProfile, fullProfile } from "./fixtures";
import { businessNavSections, businessSections } from "./section-model";
import { BusinessSections } from "./sections";

describe("businessSections", () => {
  it("keeps about and reviews, and drops hidden or empty sections", () => {
    expect(businessSections(fullProfile)).toEqual([
      "about",
      "openJobs",
      "collaborations",
      "reviews",
      "connections",
    ]);
    expect(businessSections(bareProfile)).toEqual(["about", "reviews"]);
    expect(businessNavSections(["about"])).toEqual([{ id: "about", label: copy.sections.about }]);
  });
});

describe("BusinessSections", () => {
  it("renders every section of a full profile", () => {
    render(<BusinessSections profile={fullProfile} keys={businessSections(fullProfile)} />);
    expect(screen.getByText(/We cook/)).toBeInTheDocument();
    expect(screen.getByText(/Hindi · English · zz/)).toBeInTheDocument();
    expect(screen.getByText(copy.jobs.count(2))).toBeInTheDocument();
    expect(screen.getByRole("link", { name: copy.jobs.view("Diwali reel") })).toHaveAttribute(
      "href",
      expect.stringMatching(/^\/jobs\/j1/),
    );
    expect(screen.getByText(copy.jobs.remote)).toBeInTheDocument();
    expect(screen.getByText(copy.collaborations.with("Holi campaign"))).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: copy.connections.view("Riya") }).length).toBe(3);
    expect(screen.getByText("“Paid on time.”")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: copy.reviews.starsLabel(4.6) })).toBeInTheDocument();
    expect(screen.getByText(copy.connections.count(5))).toBeInTheDocument();
    expect(screen.getByText("+3")).toBeInTheDocument();
  });

  it("shows empty states for a bare profile", () => {
    render(<BusinessSections profile={bareProfile} keys={["about", "openJobs", "reviews"]} />);
    expect(screen.getByText(copy.about.empty)).toBeInTheDocument();
    expect(screen.getByText(copy.jobs.empty)).toBeInTheDocument();
    expect(screen.getByText(copy.reviews.empty)).toBeInTheDocument();
  });
});
