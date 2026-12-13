import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ConnectionsSection, ReviewsSection } from "./section-reviews";

import type { PublicCreatorProfile } from "@aurevia/shared";

const profile = {
  stats: { connections: 10, rating: { average: 4.7, count: 3 } },
  reviews: [
    {
      rating: 5,
      text: "Great work.",
      clientName: "Chai Point",
      clientLogoUrl: null,
      clientSlug: "chai-point",
      jobTitle: "Summer reels",
      createdAt: "2026-07-01T10:00:00.000Z",
    },
  ],
  connectionsPreview: [
    { name: "Priya Sharma", avatarUrl: null, username: "priya.eats", businessSlug: null },
    { name: "FitFuel", avatarUrl: null, username: null, businessSlug: "fitfuel" },
    { name: "Closed Co", avatarUrl: null, username: null, businessSlug: null },
  ],
} as unknown as PublicCreatorProfile;

describe("ReviewsSection", () => {
  it("shows the average, count and review cards with stars", () => {
    render(<ReviewsSection profile={profile} />);
    expect(screen.getByText("4.7")).toBeInTheDocument();
    expect(screen.getByText("· 3 reviews")).toBeInTheDocument();
    expect(screen.getByText("“Great work.”")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "5 out of 5 stars" })).toBeInTheDocument();
    expect(screen.getByText("1 Jul 2026")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Chai Point" })).toHaveAttribute(
      "href",
      "/b/chai-point",
    );
  });
});

describe("ConnectionsSection", () => {
  it("links creators and live businesses to their pages, others stay plain, and counts the rest", () => {
    render(<ConnectionsSection profile={profile} />);
    expect(screen.getByRole("link", { name: "View Priya Sharma" })).toHaveAttribute(
      "href",
      "/c/priya.eats",
    );
    expect(screen.getByRole("link", { name: "View FitFuel" })).toHaveAttribute(
      "href",
      "/b/fitfuel",
    );
    expect(screen.queryByRole("link", { name: /Closed Co/ })).not.toBeInTheDocument();
    expect(screen.getByText("+7")).toBeInTheDocument();
    expect(screen.getByText("10 connections")).toBeInTheDocument();
  });
});
