import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ProofSection } from "./proof-section";

import type { CreatorSearchCard, FeaturedReview, PublicStats } from "@aurevia/shared";

const getFeaturedReviews = vi.fn<() => Promise<FeaturedReview[] | null>>();
const getPublicStats = vi.fn<() => Promise<PublicStats | null>>();
const getFeaturedCreators = vi.fn<() => Promise<CreatorSearchCard[] | null>>(() =>
  Promise.resolve(null),
);
vi.mock("@/lib/api/landing", () => ({
  getFeaturedReviews: () => getFeaturedReviews(),
  getPublicStats: () => getPublicStats(),
  getFeaturedCreators: () => getFeaturedCreators(),
}));

function review(id: string, overrides: Partial<FeaturedReview> = {}): FeaturedReview {
  return {
    id,
    rating: 5,
    text: `Review ${id}`,
    createdAt: "2026-11-02T10:00:00.000Z",
    creator: { name: `Creator ${id}`, username: id, avatarUrl: `https://cdn.example/${id}.webp` },
    business: { name: `Business ${id}`, slug: id, logoUrl: null },
    ...overrides,
  };
}

const stats: PublicStats = {
  creators: 1200,
  businesses: 340,
  jobsPosted: 910,
  paidOutPaise: 4_250_000_00,
  asOf: "2026-12-28T09:00:00.000Z",
};

describe("ProofSection", () => {
  it("renders nothing when there are neither reviews nor stats", async () => {
    getFeaturedReviews.mockResolvedValueOnce(null);
    getPublicStats.mockResolvedValueOnce(null);
    expect(await ProofSection()).toBeNull();
    getFeaturedReviews.mockResolvedValueOnce([]);
    getPublicStats.mockResolvedValueOnce(null);
    expect(await ProofSection()).toBeNull();
  });

  it("stacks several reviews and shows the stats", async () => {
    getFeaturedReviews.mockResolvedValueOnce([
      review("a"),
      review("b", { rating: 4, creator: { name: "No Avatar", username: null, avatarUrl: null } }),
      review("c"),
    ]);
    getPublicStats.mockResolvedValueOnce(stats);
    render(await ProofSection());
    expect(screen.getByText(/Review a/)).toBeInTheDocument();
    expect(screen.getByText(/Review c/)).toBeInTheDocument();
    expect(screen.getAllByText(/No Avatar/).length).toBeGreaterThan(0);
    expect(document.querySelectorAll("img").length).toBeGreaterThanOrEqual(2);
  });

  it("works with a single review and no stats, and with stats only", async () => {
    getFeaturedReviews.mockResolvedValueOnce([review("solo")]);
    getPublicStats.mockResolvedValueOnce(null);
    render(await ProofSection());
    expect(screen.getByText(/Review solo/)).toBeInTheDocument();

    getFeaturedReviews.mockResolvedValueOnce(null);
    getPublicStats.mockResolvedValueOnce(stats);
    const { container } = render(await ProofSection());
    expect(container.textContent).not.toMatch(/Review [a-z]/);
    // Money is never shown.
    expect(container.textContent).not.toContain("₹");
  });

  it("shows a creator mosaic when there are no reviews yet", async () => {
    getFeaturedReviews.mockResolvedValueOnce([]);
    getPublicStats.mockResolvedValueOnce(stats);
    getFeaturedCreators.mockResolvedValueOnce([
      {
        id: "cr1",
        username: "riya",
        displayName: "Riya Sharma",
        avatarUrl: "https://cdn.example/riya.webp",
        headline: null,
        city: null,
        niches: [],
        totalFollowers: 1000,
        primaryPlatform: "INSTAGRAM",
        startingPricePaise: 250_000,
        rating: null,
        isVerified: true,
        availability: "OPEN",
      },
    ]);
    const { container } = render(await ProofSection());
    expect(screen.getByRole("list", { name: "Creators on Aurevia" })).toBeInTheDocument();
    expect(container.textContent).not.toContain("₹");
  });
});
