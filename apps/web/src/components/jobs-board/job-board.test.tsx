import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { JobBoardPage } from "@/lib/api/public-jobs";
import { parseJobBoardParams } from "@/lib/job-board-params";

import { JobBoard } from "./job-board";
import { closesLabel, PublicJobCardView } from "./public-job-card";

import type { PublicJobCard } from "@aurevia/shared";
import type { ReactNode } from "react";

const push = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, replace: vi.fn() }),
  usePathname: () => "/jobs",
}));

const CITY = "cmcity00000000001";
vi.mock("@/lib/api/lookups", () => ({
  useLookups: () => ({
    data: {
      cities: [{ id: "cmcity00000000001", name: "Jaipur", state: "Rajasthan" }],
      categories: [],
      creatorTypes: [],
      languages: [],
      platforms: [],
      deliverables: [{ value: "INSTA_REEL", label: "Instagram Reel" }],
    },
  }),
}));

const DAY = 24 * 60 * 60 * 1000;

function job(over: Partial<PublicJobCard> = {}): PublicJobCard {
  return {
    id: "cjob1",
    slug: "cjob1-diwali-reel",
    title: "Diwali reel",
    business: {
      name: "Sharma Sweets",
      slug: "sharma-sweets",
      logoUrl: null,
      isVerified: true,
      city: "Jaipur",
      rating: null,
    },
    city: null,
    deliverables: ["INSTA_REEL", "INSTA_STORY", "YT_SHORT", "UGC_VIDEO"],
    creatorTypes: ["Food", "Lifestyle"],
    budgetMinPaise: 250_000,
    budgetMaxPaise: 500_000,
    applyBy: new Date(Date.now() + 5 * DAY + 60_000).toISOString(),
    createdAt: new Date(Date.now() - 2 * DAY).toISOString(),
    ...over,
  };
}

function page(items: PublicJobCard[], total = items.length): JobBoardPage {
  return { data: items, meta: { limit: 12, nextCursor: null, hasMore: false, total } };
}

function wrap(ui: ReactNode) {
  return render(<QueryClientProvider client={new QueryClient()}>{ui}</QueryClientProvider>);
}

beforeEach(() => push.mockClear());

describe("PublicJobCardView", () => {
  it("shows the job at a glance and links to the job and the business", () => {
    wrap(<PublicJobCardView job={job()} isNew />);
    expect(screen.getByRole("link", { name: "Diwali reel" })).toHaveAttribute(
      "href",
      "/jobs/cjob1-diwali-reel",
    );
    expect(screen.getByRole("link", { name: "Sharma Sweets" })).toHaveAttribute(
      "href",
      "/b/sharma-sweets",
    );
    expect(screen.getByRole("img", { name: "Verified business" })).toBeInTheDocument();
    expect(screen.getByText("₹2,500 – ₹5,000")).toBeInTheDocument();
    expect(screen.getByText("+1")).toBeInTheDocument();
    expect(screen.getByText("Food · Lifestyle")).toBeInTheDocument();
    expect(screen.getByText("Remote")).toBeInTheDocument();
    expect(screen.getByText("Posted 2 days ago")).toBeInTheDocument();
    expect(screen.getByText("Closes in 5 days")).toBeInTheDocument();
    expect(screen.getByText("New")).toBeInTheDocument();
  });

  it("counts down to the apply-by date", () => {
    const now = Date.parse("2026-12-10T10:00:00Z");
    expect(closesLabel("2026-12-10T20:00:00Z", now)).toBe("Closes today");
    expect(closesLabel("2026-12-11T12:00:00Z", now)).toBe("Closes tomorrow");
    expect(closesLabel("2026-12-14T10:00:00Z", now)).toBe("Closes in 4 days");
  });
});

describe("JobBoard", () => {
  it("renders the server's first page with the count", () => {
    wrap(<JobBoard filters={parseJobBoardParams({})} initialPage={page([job()], 31)} />);
    expect(screen.getByText("31 open jobs")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Diwali reel" })).toBeInTheDocument();
    expect(screen.getByText("You've seen every open job.")).toBeInTheDocument();
  });

  it("search and sort update the URL", () => {
    wrap(<JobBoard filters={parseJobBoardParams({})} initialPage={page([job()])} />);
    fireEvent.change(screen.getByRole("searchbox", { name: "Search jobs" }), {
      target: { value: "  reel " },
    });
    fireEvent.submit(screen.getByRole("search"));
    expect(push).toHaveBeenCalledWith("/jobs?q=reel", { scroll: false });
  });

  it("shows removable chips for active filters", () => {
    wrap(
      <JobBoard
        filters={parseJobBoardParams({ cityId: CITY, budgetMin: "1000", sort: "apply_by" })}
        initialPage={page([job()])}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Remove filter: Jaipur" }));
    expect(push).toHaveBeenCalledWith("/jobs?budgetMin=1000&sort=apply_by", { scroll: false });
    fireEvent.click(screen.getByRole("button", { name: "Remove filter: From ₹1,000" }));
    expect(push).toHaveBeenLastCalledWith(`/jobs?cityId=${CITY}&sort=apply_by`, {
      scroll: false,
    });
  });

  it("has an empty state that clears the filters", () => {
    wrap(
      <JobBoard filters={parseJobBoardParams({ remote: "1", q: "zzz" })} initialPage={page([])} />,
    );
    expect(screen.getByText("No jobs match these filters")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(push).toHaveBeenCalledWith("/jobs", { scroll: false });
  });
});
