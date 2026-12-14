import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { creatorCardCopy as copy } from "./copy";
import { CreatorCard } from "./creator-card";

import type { CreatorSearchCard } from "@aurevia/shared";

const creator: CreatorSearchCard = {
  id: "cr1",
  username: "riya",
  displayName: "Riya Sharma",
  avatarUrl: "https://cdn.example/riya.jpg",
  headline: null,
  city: { name: "Jaipur", state: "Rajasthan" },
  niches: ["Food", "Travel"],
  totalFollowers: 125_000,
  primaryPlatform: "INSTAGRAM",
  startingPricePaise: 250_000,
  rating: { average: 4.75, count: 9 },
  isVerified: true,
  availability: "OPEN",
};

describe("CreatorCard", () => {
  it("links the whole card to the portfolio and shows every fact", () => {
    render(<CreatorCard creator={creator} actions={<button>Invite</button>} corner={<i>c</i>} />);
    expect(screen.getByRole("link")).toHaveAttribute("href", "/c/riya");
    expect(screen.getByText("Riya Sharma")).toBeInTheDocument();
    expect(screen.getByLabelText(copy.verified)).toBeInTheDocument();
    expect(screen.getByText("Food · Travel")).toBeInTheDocument();
    expect(screen.getByText("Jaipur")).toBeInTheDocument();
    expect(screen.getByLabelText(copy.ratingLabel("4.8", 9))).toBeInTheDocument();
    expect(screen.getByText(copy.availability.OPEN)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Invite" })).toBeInTheDocument();
  });

  it("falls back for a creator with no username, avatar, rates, rating or city", () => {
    render(
      <CreatorCard
        creator={{
          ...creator,
          username: null,
          displayName: null,
          avatarUrl: null,
          city: null,
          niches: [],
          startingPricePaise: null,
          rating: null,
          isVerified: false,
          availability: "BUSY",
        }}
      />,
    );
    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.getByText(copy.unnamed)).toBeInTheDocument();
    expect(screen.getByText(copy.noRates)).toBeInTheDocument();
    expect(screen.getByText(copy.noRating)).toBeInTheDocument();
    expect(screen.getByText(copy.availability.BUSY)).toBeInTheDocument();
    expect(screen.queryByLabelText(copy.verified)).toBeNull();
  });
});
