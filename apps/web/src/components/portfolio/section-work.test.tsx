import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { WorkSection } from "./section-work";

import type { PublicCreatorProfile, PublicWorkItem } from "@aurevia/shared";

const item = (over: Partial<PublicWorkItem>): PublicWorkItem => ({
  kind: "IMAGE",
  title: "Untitled",
  brandName: null,
  platform: null,
  category: null,
  imageUrl: null,
  thumbUrl: null,
  url: null,
  metrics: null,
  publishedAt: null,
  isFeatured: false,
  ...over,
});

const profile = {
  work: [
    item({
      kind: "IMAGE",
      title: "Diwali shoot",
      category: "Food",
      imageUrl: "https://cdn/x.webp",
      thumbUrl: "https://cdn/x_thumb.webp",
      isFeatured: true,
    }),
    item({
      kind: "REEL_LINK",
      title: "Summer reel",
      category: "Food",
      platform: "INSTAGRAM",
      url: "https://instagram.com/reel/a",
      metrics: { views: 120_000, likes: 4300 },
      publishedAt: "2026-06-01",
    }),
    item({ kind: "CAMPAIGN", title: "Store launch", brandName: "FitFuel", category: "Fitness" }),
  ],
} as PublicCreatorProfile;

describe("WorkSection", () => {
  it("shows the featured row, metrics and a safe outbound link card", () => {
    render(<WorkSection profile={profile} />);
    expect(screen.getByText("Featured")).toBeInTheDocument();
    const reel = screen.getByRole("link", { name: "Watch on Instagram" });
    expect(reel).toHaveAttribute("rel", "noopener noreferrer nofollow");
    expect(screen.getByText("120K")).toBeInTheDocument();
    expect(screen.getByText("Jun 2026")).toBeInTheDocument();
    expect(screen.getByText("FitFuel")).toBeInTheDocument();
  });

  it("filters by kind bucket and by category", async () => {
    const user = userEvent.setup();
    render(<WorkSection profile={profile} />);

    await user.click(screen.getByRole("button", { name: "Videos & reels" }));
    // The featured row stays; only the grid filters down to the one reel.
    expect(screen.getAllByRole("listitem")).toHaveLength(1);
    expect(screen.getAllByText("Summer reel").length).toBeGreaterThan(0);

    await user.click(screen.getByRole("button", { name: "Fitness" }));
    expect(screen.getAllByRole("listitem")).toHaveLength(1);
    expect(screen.getByText("Store launch")).toBeInTheDocument();
  });

  it("opens the image lightbox", async () => {
    const user = userEvent.setup();
    render(<WorkSection profile={profile} />);
    await user.click(screen.getAllByRole("button", { name: 'Open "Diwali shoot"' })[0]!);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Diwali shoot" })).toHaveAttribute(
      "src",
      "https://cdn/x.webp",
    );
  });
});
