import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { landingCopy } from "@/app/(marketing)/copy";

import {
  BriefMock,
  ChatMock,
  DEMO_FEE_PAISE,
  DEMO_GST_PAISE,
  DEMO_PLATFORM_FEE_PAISE,
  DEMO_TOTAL_PAISE,
  DeliverMock,
  PayMock,
  ShortlistMock,
} from "./workflow-mocks";

import type { CreatorSearchCard, FeaturedReview, PublicJobCard } from "@aurevia/shared";

const copy = landingCopy.workflow.mocks;

const creator: CreatorSearchCard = {
  id: "cr1",
  username: "riya",
  displayName: "Riya Sharma",
  avatarUrl: "https://cdn.example/riya.webp",
  headline: null,
  city: { name: "Jaipur", state: "Rajasthan" },
  niches: ["Food"],
  totalFollowers: 125_000,
  primaryPlatform: "INSTAGRAM",
  startingPricePaise: 250_000,
  rating: { average: 4.75, count: 9 },
  isVerified: true,
  availability: "OPEN",
};

const bare: CreatorSearchCard = {
  ...creator,
  id: "cr2",
  username: null,
  displayName: null,
  avatarUrl: null,
  city: null,
  startingPricePaise: null,
  rating: null,
  isVerified: false,
};

const job: PublicJobCard = {
  id: "job_1",
  slug: "job_1-menu-reels",
  title: "Menu launch reels",
  business: {
    name: "Spice Route Kitchen",
    slug: "spice-route",
    logoUrl: null,
    isVerified: true,
    city: "Pune",
    rating: null,
  },
  city: null,
  deliverables: ["INSTA_REEL"],
  creatorTypes: [],
  budgetMinPaise: 500_000,
  budgetMaxPaise: 800_000,
  applyBy: new Date(Date.now() + 10 * 86_400_000).toISOString(),
  createdAt: new Date().toISOString(),
};

const review: FeaturedReview = {
  id: "rev1",
  rating: 4,
  text: "Reels went live on time and the footfall was visible that weekend.",
  createdAt: "2026-11-02T10:00:00.000Z",
  creator: { name: "Riya Sharma", username: "riya", avatarUrl: null },
  business: { name: "Spice Route Kitchen", slug: "spice-route", logoUrl: null },
};

describe("workflow mocks", () => {
  it("shortlist shows an avatar, verified badge, city and price when present", () => {
    render(<ShortlistMock creators={[creator, bare]} />);
    expect(screen.getByText("Riya Sharma")).toBeInTheDocument();
    expect(screen.getByText("Jaipur")).toBeInTheDocument();
    expect(document.querySelector("img")).toHaveAttribute("src", expect.stringContaining("riya"));
    // The bare creator has no name, city or price: still one row, no crash.
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
  });

  it("brief renders the real job card, or the offer addressed to the creator", () => {
    const { rerender } = render(<BriefMock job={job} creator={null} />);
    expect(screen.getByText("Menu launch reels")).toBeInTheDocument();

    rerender(<BriefMock job={null} creator={creator} />);
    expect(screen.getByText(copy.offerTo("Riya Sharma"))).toBeInTheDocument();

    rerender(<BriefMock job={null} creator={null} />);
    expect(screen.getAllByText(copy.offerTitle).length).toBeGreaterThan(0);
  });

  it("chat alternates sides and works without a creator", () => {
    const { rerender } = render(<ChatMock creator={creator} />);
    expect(screen.getAllByRole("listitem").length).toBe(copy.chatMessages.length);
    rerender(<ChatMock creator={null} />);
    expect(screen.getAllByRole("listitem").length).toBe(copy.chatMessages.length);
  });

  it("pay adds the platform fee and GST on top of the creator fee", () => {
    render(<PayMock />);
    expect(DEMO_TOTAL_PAISE).toBe(DEMO_FEE_PAISE + DEMO_PLATFORM_FEE_PAISE + DEMO_GST_PAISE);
    expect(screen.getAllByText(/6,000/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/6,708/).length).toBeGreaterThan(0);
  });

  it("deliver shows the review stars and text, or a placeholder without one", () => {
    const { rerender } = render(<DeliverMock review={review} />);
    expect(screen.getByText(/footfall was visible/)).toBeInTheDocument();
    rerender(<DeliverMock review={null} />);
    expect(screen.queryByText(/footfall was visible/)).not.toBeInTheDocument();
  });
});
