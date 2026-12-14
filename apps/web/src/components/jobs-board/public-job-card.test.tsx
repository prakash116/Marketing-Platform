import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { jobsBoardCopy } from "./copy";
import { closesLabel, daysLeft, PublicJobCardView } from "./public-job-card";

import type { PublicJobCard } from "@aurevia/shared";

const copy = jobsBoardCopy.card;
const DAY = 24 * 60 * 60 * 1000;
const now = Date.now();

const job: PublicJobCard = {
  id: "j1",
  slug: "j1-diwali-reel",
  title: "Diwali reel",
  business: {
    name: "Spice Route",
    slug: "spice-route",
    logoUrl: "https://cdn.example/logo.png",
    isVerified: true,
    city: "Jaipur",
    rating: null,
  },
  city: { id: "c1", name: "Jaipur", state: "Rajasthan" },
  deliverables: ["INSTA_REEL", "INSTA_STORY", "YT_SHORT", "YT_VIDEO"],
  creatorTypes: ["Food", "Travel"],
  budgetMinPaise: 500_000,
  budgetMaxPaise: 1_000_000,
  applyBy: new Date(now + 10 * DAY).toISOString(),
  createdAt: new Date(now - 2 * DAY).toISOString(),
};

describe("daysLeft / closesLabel", () => {
  it("counts whole days and never goes negative", () => {
    expect(daysLeft(new Date(now + 2.5 * DAY).toISOString(), now)).toBe(2);
    expect(daysLeft(new Date(now - DAY).toISOString(), now)).toBe(0);
  });

  it("picks the right phrase", () => {
    expect(closesLabel(new Date(now + 1000).toISOString(), now)).toBe(copy.closesToday);
    expect(closesLabel(new Date(now + 1.5 * DAY).toISOString(), now)).toBe(copy.closesTomorrow);
    expect(closesLabel(new Date(now + 5 * DAY).toISOString(), now)).toBe(copy.closesIn(5));
  });
});

describe("PublicJobCardView", () => {
  it("renders a full card with links, badges, deliverable overflow and the action slot", () => {
    render(<PublicJobCardView job={job} isNew action={<button>Save</button>} headingLevel="h2" />);
    expect(screen.getByRole("heading", { level: 2, name: "Diwali reel" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Diwali reel" })).toHaveAttribute(
      "href",
      "/jobs/j1-diwali-reel",
    );
    expect(screen.getByRole("link", { name: "Spice Route" })).toHaveAttribute(
      "href",
      "/b/spice-route",
    );
    expect(screen.getByRole("img", { name: copy.verified })).toBeInTheDocument();
    expect(screen.getByText(copy.new)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save" })).toBeInTheDocument();
    expect(screen.getByText("+1")).toBeInTheDocument();
    expect(screen.getByText("Food · Travel")).toBeInTheDocument();
    expect(screen.getByText("Jaipur")).toBeInTheDocument();
    expect(screen.getByText(/Closes in (9|10) days/)).toBeInTheDocument();
  });

  it("falls back for remote, unverified, unlinked, any-creator jobs closing soon", () => {
    render(
      <PublicJobCardView
        job={{
          ...job,
          business: { ...job.business, slug: null, logoUrl: null, isVerified: false },
          city: null,
          deliverables: [],
          creatorTypes: [],
          applyBy: new Date(now + 1000).toISOString(),
        }}
        href="/creator/jobs/j1"
      />,
    );
    expect(screen.getByRole("link", { name: "Diwali reel" })).toHaveAttribute(
      "href",
      "/creator/jobs/j1",
    );
    expect(screen.queryByRole("link", { name: "Spice Route" })).toBeNull();
    expect(screen.getByText("Spice Route")).toBeInTheDocument();
    expect(screen.getByText("S")).toBeInTheDocument();
    expect(screen.getByText(copy.remote)).toBeInTheDocument();
    expect(screen.getByText(copy.anyCreator)).toBeInTheDocument();
    expect(screen.getByText(copy.closesToday)).toBeInTheDocument();
    expect(screen.queryByText(copy.new)).toBeNull();
  });
});
