import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useAuthStore } from "@/stores/auth-store";

import { RatesSection } from "./section-rates";

import type { MeResponse, PublicCreatorProfile } from "@aurevia/shared";
import type { ReactNode } from "react";

vi.mock("@/lib/api/business", () => ({
  useBusinessJobs: () => ({ data: { data: [] }, isLoading: false }),
  useInviteCreator: () => ({ mutate: vi.fn(), isPending: false, isError: false }),
}));

const profile = {
  username: "riya",
  displayName: "Riya Sharma",
  inviteId: "cp1",
  viewer: { isSelf: false, role: "anonymous", connectionStatus: "none", canMessage: false },
  rateGroups: [
    {
      platform: "INSTAGRAM",
      label: "Instagram",
      rates: [
        {
          deliverable: "INSTA_REEL",
          label: "Instagram Reel",
          pricePaise: 4_000_000,
          note: "60 s, 1 revision",
        },
      ],
    },
    {
      platform: "OTHER",
      label: "Other",
      rates: [{ deliverable: "CUSTOM", label: "Podcast", pricePaise: 500_000, note: null }],
    },
  ],
} as unknown as PublicCreatorProfile;

function wrap(ui: ReactNode) {
  return render(<QueryClientProvider client={new QueryClient()}>{ui}</QueryClientProvider>);
}

afterEach(() => {
  useAuthStore.setState({ session: null, hydrated: false });
});

describe("RatesSection", () => {
  it("groups by platform and prints prices without .00", () => {
    useAuthStore.setState({ hydrated: true });
    wrap(<RatesSection profile={profile} />);
    expect(screen.getByRole("region", { name: "Instagram" })).toBeInTheDocument();
    expect(screen.getByText("₹40,000")).toBeInTheDocument();
    expect(screen.getByText("₹5,000")).toBeInTheDocument();
    expect(screen.getByText("60 s, 1 revision")).toBeInTheDocument();
  });

  it("logged out: each row's Hire goes to login with a return path", () => {
    useAuthStore.setState({ hydrated: true });
    wrap(<RatesSection profile={profile} />);
    expect(screen.getByRole("link", { name: "Hire for Instagram Reel" })).toHaveAttribute(
      "href",
      "/login?next=%2Fc%2Friya",
    );
  });

  it("a business gets a dialog pre-filled for the clicked deliverable", async () => {
    useAuthStore.setState({ hydrated: true });
    useAuthStore.getState().setSession("t", 900, {
      id: "b1",
      activeRole: "BUSINESS",
      profiles: { creator: null, business: { id: "bp1" } },
    } as MeResponse);
    const user = userEvent.setup();
    wrap(<RatesSection profile={profile} />);

    await user.click(screen.getByRole("button", { name: "Hire for Instagram Reel" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText("Hire Riya Sharma")).toBeInTheDocument();
  });

  it("the owner sees no Hire buttons", () => {
    useAuthStore.setState({ hydrated: true });
    wrap(
      <RatesSection
        profile={{
          ...profile,
          viewer: { isSelf: true, role: "creator", connectionStatus: "none", canMessage: false },
        }}
      />,
    );
    expect(screen.queryByText("Hire")).not.toBeInTheDocument();
  });
});
