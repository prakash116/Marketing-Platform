import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { landingCopy } from "@/app/(marketing)/copy";

import { JobsStrip } from "./jobs-strip";

import type { PublicJobCard } from "@aurevia/shared";

const getOpenJobs = vi.fn<() => Promise<PublicJobCard[] | null>>();
vi.mock("@/lib/api/landing", () => ({ getOpenJobs: () => getOpenJobs() }));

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

describe("JobsStrip", () => {
  it("renders nothing when the API has no jobs or is down", async () => {
    getOpenJobs.mockResolvedValueOnce(null);
    expect(await JobsStrip()).toBeNull();
    getOpenJobs.mockResolvedValueOnce([]);
    expect(await JobsStrip()).toBeNull();
  });

  it("lists the jobs as board cards with a link to the board", async () => {
    getOpenJobs.mockResolvedValueOnce([job]);
    render(await JobsStrip());
    expect(screen.getByRole("link", { name: "Menu launch reels" })).toHaveAttribute(
      "href",
      "/jobs/job_1-menu-reels",
    );
    expect(screen.getByRole("link", { name: landingCopy.jobs.seeAll })).toHaveAttribute(
      "href",
      "/jobs",
    );
    expect(screen.getByText("New")).toBeInTheDocument();
  });
});
