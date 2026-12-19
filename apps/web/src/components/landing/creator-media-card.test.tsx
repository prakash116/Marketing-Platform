import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { landingCopy } from "@/app/(marketing)/copy";

import { CreatorMediaCard, CreatorMediaCardSkeleton } from "./creator-media-card";

import type { CreatorSearchCard } from "@aurevia/shared";

const copy = landingCopy.hero.featured;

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

describe("CreatorMediaCard", () => {
  it("links to the portfolio and shows followers, rating, price and city", () => {
    render(<CreatorMediaCard creator={creator} priority />);
    expect(
      screen.getByRole("link", { name: new RegExp(copy.view("Riya Sharma")) }),
    ).toHaveAttribute("href", "/c/riya");
    expect(screen.getByLabelText(copy.followers("125K"))).toHaveTextContent("125K");
    expect(screen.getByLabelText(copy.rating("4.8"))).toBeInTheDocument();
    expect(screen.getByText(copy.from("₹2,500"))).toBeInTheDocument();
    expect(screen.getByText("Jaipur")).toBeInTheDocument();
    expect(document.querySelector("img")).toHaveAttribute("src", expect.stringContaining("riya"));
  });

  it("is a plain card without a username, and the skeleton has the same footprint", () => {
    const { container } = render(
      <CreatorMediaCard
        creator={{ ...creator, username: null, rating: null, startingPricePaise: null, city: null }}
      />,
    );
    expect(screen.queryByRole("link")).toBeNull();
    expect(container.querySelector(".aspect-\\[4\\/5\\]")).not.toBeNull();
    const skeleton = render(<CreatorMediaCardSkeleton />);
    expect(skeleton.container.querySelector(".aspect-\\[4\\/5\\]")).not.toBeNull();
  });
});
