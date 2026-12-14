import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useAuthStore } from "@/stores/auth-store";

import { JobActionCard, JobMobileBar } from "./job-actions";

import type { MeResponse, PublicJobDetail, PublicJobViewer } from "@aurevia/shared";
import type { ReactNode } from "react";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));

let viewer: PublicJobViewer | undefined;
const toggleSave = vi.fn();
vi.mock("@/lib/api/public-jobs", () => ({
  jobViewerKey: (id: string) => ["public", "job-viewer", id],
  usePublicJobViewer: (_id: string, signedIn: boolean) => ({
    viewer: signedIn ? viewer : undefined,
    ready: !signedIn || viewer !== undefined,
  }),
  useToggleSaveJob: () => ({ mutate: toggleSave, isPending: false }),
}));

const applyMutate = vi.fn();
vi.mock("@/lib/api/jobs", () => ({
  useApplyToJob: () => ({ mutate: applyMutate, isPending: false }),
}));
vi.mock("@/lib/api/creator", () => ({
  useCreatorMe: () => ({
    data: { rates: [{ deliverable: "INSTA_REEL", pricePaise: 4_000_000 }] },
  }),
}));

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
    rating: null,
  },
  city: { id: "c1", name: "Delhi", state: "Delhi" },
  deliverables: ["INSTA_REEL"],
  creatorTypes: [],
  budgetMinPaise: 150_000,
  budgetMaxPaise: 300_000,
  applyBy: new Date(Date.now() + 5 * DAY).toISOString(),
  createdAt: new Date().toISOString(),
  description: "A 30s reel.",
  creatorsNeeded: 1,
  deliverBy: new Date(Date.now() + 20 * DAY).toISOString(),
  categories: [],
  referenceFiles: [],
  viewer: { isOwner: false, canApply: false, alreadyApplied: false, saved: false },
};

const base: PublicJobViewer = {
  isOwner: false,
  canApply: false,
  alreadyApplied: false,
  saved: false,
};

function signIn(role: "CREATOR" | "BUSINESS") {
  useAuthStore.setState({ hydrated: true });
  useAuthStore.getState().setSession("t", 900, {
    id: "u1",
    activeRole: role,
    profiles: { creator: null, business: null },
  } as MeResponse);
}

function wrap(ui: ReactNode) {
  return render(<QueryClientProvider client={new QueryClient()}>{ui}</QueryClientProvider>);
}

beforeEach(() => {
  viewer = undefined;
  applyMutate.mockClear();
  toggleSave.mockClear();
});
afterEach(() => useAuthStore.setState({ session: null, hydrated: false }));

describe("Job page actions", () => {
  it("logged out: Log in to apply keeps the job as the return path", () => {
    useAuthStore.setState({ hydrated: true });
    wrap(<JobActionCard job={job} roleHint={null} />);
    expect(screen.getByRole("link", { name: "Log in to apply" })).toHaveAttribute(
      "href",
      "/login?next=%2Fjobs%2Fcjob1-menu-reel",
    );
    expect(screen.queryByRole("button", { name: /Save job/ })).not.toBeInTheDocument();
  });

  it("shows a placeholder, not the login button, while a signed-in visitor's session loads", () => {
    wrap(<JobActionCard job={job} roleHint="CREATOR" />);
    expect(screen.queryByRole("link", { name: "Log in to apply" })).not.toBeInTheDocument();
  });

  it("the owner gets Manage job", () => {
    signIn("BUSINESS");
    viewer = { ...base, isOwner: true };
    wrap(<JobActionCard job={job} roleHint="BUSINESS" />);
    expect(screen.getByRole("link", { name: /Manage job/ })).toHaveAttribute(
      "href",
      "/business/jobs/cjob1",
    );
  });

  it("another business sees no Apply, and no phone bar at all", () => {
    signIn("BUSINESS");
    viewer = base;
    const { container } = wrap(
      <>
        <JobActionCard job={job} roleHint="BUSINESS" />
        <JobMobileBar job={job} roleHint="BUSINESS" />
      </>,
    );
    expect(screen.queryByRole("button", { name: /Apply/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Apply|Manage/ })).not.toBeInTheDocument();
    expect(container.querySelector(".fixed")).toBeNull();
  });

  it("a creator who applied sees Applied, linking to their applications", () => {
    signIn("CREATOR");
    viewer = { ...base, alreadyApplied: true, saved: true };
    wrap(<JobActionCard job={job} roleHint="CREATOR" />);
    expect(screen.getByRole("link", { name: /Applied/ })).toHaveAttribute(
      "href",
      "/creator/jobs/applications",
    );
    expect(screen.getByRole("button", { name: /Saved/ })).toHaveAttribute("aria-pressed", "true");
  });

  it("a creator can save and apply; the quote starts from their rate card", () => {
    signIn("CREATOR");
    viewer = { ...base, canApply: true };
    wrap(<JobActionCard job={job} roleHint="CREATOR" />);

    fireEvent.click(screen.getByRole("button", { name: /Save job/ }));
    expect(toggleSave).toHaveBeenCalledWith(
      { jobId: expect.any(String), save: true },
      expect.anything(),
    );

    fireEvent.click(screen.getByRole("button", { name: "Apply now" }));
    const quote = screen.getByLabelText("Your quote (₹)");
    expect(quote).toHaveValue("40000");
    expect(screen.getByText(/Their budget is ₹1,500 – ₹3,000/)).toBeInTheDocument();

    // Empty message: a readable error, and nothing is sent.
    fireEvent.click(screen.getByRole("button", { name: "Send application" }));
    expect(screen.getByText("Write a short message to the business.")).toBeInTheDocument();
    expect(applyMutate).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText("Message to the business"), {
      target: { value: "Happy to shoot this." },
    });
    fireEvent.change(quote, { target: { value: "2,500" } });
    fireEvent.click(screen.getByRole("button", { name: "Send application" }));
    expect(applyMutate).toHaveBeenCalledWith(
      { message: "Happy to shoot this.", quotePaise: 250_000 },
      expect.anything(),
    );
  });
});
