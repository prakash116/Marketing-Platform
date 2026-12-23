import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { MotionProvider } from "@/components/motion/motion-provider";

import { DirectoryCard } from "./directory-card";

import type { PublicCreatorListItem } from "@aurevia/shared";

function creator(extra: Partial<PublicCreatorListItem> = {}): PublicCreatorListItem {
  return {
    username: "vikram.laughs",
    displayName: "Vikram Singh",
    bio: "Comedy sketches about office life.",
    avatarUrl: "https://cdn.example/vikram.webp",
    coverUrl: null,
    city: "Chandigarh",
    types: ["Actor/Actress"],
    categories: ["Content Creator", "Actor/Actress"],
    totalFollowers: 764_000,
    platforms: ["INSTAGRAM", "MOJ", "YOUTUBE"],
    startingPricePaise: 1_500_000,
    isVerified: true,
    ...extra,
  };
}

function renderCard(item: PublicCreatorListItem) {
  return render(
    <MotionProvider>
      <DirectoryCard creator={item} index={0} />
    </MotionProvider>,
  );
}

describe("DirectoryCard", () => {
  it("links the whole card to the public profile and shows the key facts", () => {
    renderCard(creator());
    expect(screen.getByRole("link", { name: "Vikram Singh" })).toHaveAttribute(
      "href",
      "/c/vikram.laughs",
    );
    expect(screen.getByText("@vikram.laughs")).toBeInTheDocument();
    expect(screen.getByText("Verified")).toBeInTheDocument();
    expect(screen.getByText("Chandigarh")).toBeInTheDocument();
    // Types and categories are merged without duplicates.
    const niches = within(screen.getByRole("list", { name: "Niches" })).getAllByRole("listitem");
    expect(niches.map((item) => item.textContent)).toEqual(["Actor/Actress", "Content Creator"]);
    expect(screen.getByText("764K")).toBeInTheDocument();
    expect(screen.getByText(/Instagram, Moj, YouTube/)).toBeInTheDocument();
    expect(screen.getByText("₹15,000")).toBeInTheDocument();
  });

  it("falls back to a bio placeholder, an initial and Ask when details are missing", () => {
    renderCard(
      creator({ bio: null, avatarUrl: null, startingPricePaise: null, isVerified: false }),
    );
    expect(screen.getByText(/Explore this creator's work/)).toBeInTheDocument();
    expect(screen.getAllByText("V").length).toBeGreaterThan(0);
    expect(screen.getByText("Ask")).toBeInTheDocument();
    expect(screen.queryByText("Verified")).not.toBeInTheDocument();
  });
});
