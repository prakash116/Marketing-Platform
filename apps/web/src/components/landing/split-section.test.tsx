import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { landingCopy } from "@/app/(marketing)/copy";

import { EarningsMock, SplitSection } from "./split-section";

import type { CreatorSearchCard } from "@aurevia/shared";

const getFeaturedCreators = vi.fn<() => Promise<CreatorSearchCard[] | null>>();
vi.mock("@/lib/api/landing", () => ({ getFeaturedCreators: () => getFeaturedCreators() }));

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

const copy = landingCopy.split;

describe("SplitSection", () => {
  it("shows both panels with their points and CTAs, plus the featured creator", async () => {
    getFeaturedCreators.mockResolvedValueOnce([creator]);
    render(await SplitSection());
    expect(screen.getByRole("heading", { name: copy.business.title })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: copy.creator.title })).toBeInTheDocument();
    for (const point of [...copy.business.points, ...copy.creator.points]) {
      expect(screen.getByText(point)).toBeInTheDocument();
    }
    expect(screen.getByText("Riya Sharma")).toBeInTheDocument();
    expect(screen.getAllByRole("link").length).toBeGreaterThanOrEqual(4);
  });

  it("falls back to the earnings demo when no creator is featured", async () => {
    getFeaturedCreators.mockResolvedValueOnce(null);
    render(await SplitSection());
    expect(screen.queryByText("Riya Sharma")).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: copy.business.title })).toBeInTheDocument();
  });

  it("earnings demo lists the rows as a list", () => {
    render(<EarningsMock />);
    expect(screen.getAllByRole("listitem").length).toBeGreaterThan(0);
  });
});
