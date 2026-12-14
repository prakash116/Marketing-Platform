import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { budgetText, JobBody, JobBusinessCard, JobHeader, SimilarJobs } from "./job-details";

import type { PublicJobCard, PublicJobDetail } from "@aurevia/shared";

const DAY = 24 * 60 * 60 * 1000;

const job: PublicJobDetail = {
  id: "cjob1",
  slug: "cjob1-menu-reel",
  title: "Menu reel",
  business: {
    name: "Spice Route",
    slug: "spice-route",
    logoUrl: null,
    isVerified: true,
    city: "Delhi",
    rating: { average: 4.6, count: 12 },
  },
  city: { id: "c1", name: "Delhi", state: "Delhi" },
  deliverables: ["INSTA_REEL", "INSTA_POST"],
  creatorTypes: ["Food creator"],
  budgetMinPaise: 150_000,
  budgetMaxPaise: 300_000,
  applyBy: new Date(Date.now() + 5 * DAY).toISOString(),
  createdAt: new Date(Date.now() - 2 * DAY).toISOString(),
  description: "A 30s reel featuring three dishes.\nShoot at the restaurant.",
  creatorsNeeded: 2,
  deliverBy: new Date(Date.now() + 20 * DAY).toISOString(),
  categories: ["Food"],
  referenceFiles: [{ id: "m1", url: "https://cdn.example/ref.jpg", thumbUrl: null }],
  viewer: { isOwner: false, canApply: false, alreadyApplied: false, saved: false },
};

const remote: PublicJobDetail = {
  ...job,
  id: "cjob2",
  slug: "cjob2-ugc",
  title: "UGC video",
  city: null,
  business: { ...job.business, slug: null, isVerified: false, rating: null, city: null },
  creatorTypes: [],
  categories: [],
  referenceFiles: [],
  creatorsNeeded: 1,
};

describe("JobHeader", () => {
  it("shows the title, a verified business link and the key facts", () => {
    render(<JobHeader job={job} />);
    expect(screen.getByRole("heading", { level: 1, name: "Menu reel" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Spice Route/ })).toHaveAttribute(
      "href",
      "/b/spice-route",
    );
    expect(screen.getByText("Delhi", { exact: false })).toBeInTheDocument();
    expect(screen.getByText(/2 creators/)).toBeInTheDocument();
  });

  it("marks a remote job and keeps an unlinked business as text", () => {
    render(<JobHeader job={remote} />);
    expect(screen.queryByRole("link", { name: /Spice Route/ })).toBeNull();
    expect(screen.getByText(/Remote/)).toBeInTheDocument();
  });
});

describe("JobBody", () => {
  it("renders deliverables, who they want, categories, the brief and reference files", () => {
    render(<JobBody job={job} />);
    expect(screen.getByText("Instagram Reel")).toBeInTheDocument();
    expect(screen.getByText("Food creator")).toBeInTheDocument();
    expect(screen.getByText("Food")).toBeInTheDocument();
    expect(screen.getByText(/three dishes/)).toBeInTheDocument();
    expect(screen.getAllByRole("img").length).toBeGreaterThan(0);
  });

  it("leaves optional sections out for a bare job", () => {
    render(<JobBody job={remote} />);
    expect(screen.queryByText("Food")).toBeNull();
    expect(screen.queryAllByRole("img")).toHaveLength(0);
  });
});

describe("JobBusinessCard and SimilarJobs", () => {
  it("links to the business page with its rating", () => {
    render(<JobBusinessCard job={job} />);
    expect(screen.getAllByRole("link")[0]).toHaveAttribute("href", "/b/spice-route");
    expect(screen.getByText(/4\.6/)).toBeInTheDocument();
  });

  it("renders a card per similar job and nothing when the list is empty", () => {
    const cards: PublicJobCard[] = [job, remote];
    const { unmount } = render(<SimilarJobs jobs={cards} />);
    expect(screen.getByRole("link", { name: "UGC video" })).toHaveAttribute(
      "href",
      "/jobs/cjob2-ugc",
    );
    unmount();
    const { container } = render(<SimilarJobs jobs={[]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("budgetText formats the range", () => {
    expect(budgetText(job)).toMatch(/1,500.*3,000/);
  });
});
