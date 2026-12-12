import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useAuthStore } from "@/stores/auth-store";

import { PortfolioHero } from "./hero";

import type { MeResponse, PublicCreatorProfile } from "@aurevia/shared";
import type { ReactNode } from "react";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));

vi.mock("@/lib/api/business", () => ({
  useBusinessJobs: () => ({ data: { data: [] }, isLoading: false }),
  useInviteCreator: () => ({ mutate: vi.fn(), isPending: false, isError: false }),
}));

function profile(over: Partial<PublicCreatorProfile> = {}): PublicCreatorProfile {
  return {
    username: "riya",
    displayName: "Riya Sharma",
    bio: null,
    avatarUrl: null,
    coverUrl: null,
    city: { name: "Delhi", state: "Delhi" },
    headline: "Food creator",
    availability: "OPEN",
    availableFrom: null,
    workModes: [],
    audience: null,
    languages: [{ code: "hi", label: "Hindi" }],
    types: [],
    categories: [],
    platforms: [],
    totalFollowers: 12_400,
    rates: [],
    samples: [],
    isVerified: true,
    portfolioUrl: "https://aurevia.in/c/riya",
    updatedAt: "",
    inviteId: "cp1",
    sections: [],
    settings: { showFollowerCounts: true, themeAccent: "primary" },
    stats: {
      totalFollowers: 12_400,
      projectsCompleted: 7,
      clients: 3,
      connections: 2,
      rating: { average: 4.7, count: 3 },
    },
    work: [],
    experience: [],
    training: [],
    rateGroups: [],
    reviews: [],
    connectionsPreview: [],
    viewer: { isSelf: false, role: "anonymous", connectionStatus: "none", canMessage: false },
    ...over,
  };
}

function wrap(ui: ReactNode) {
  return render(<QueryClientProvider client={new QueryClient()}>{ui}</QueryClientProvider>);
}

afterEach(() => {
  useAuthStore.setState({ session: null, hydrated: false });
});

describe("PortfolioHero", () => {
  it("logged out: Hire and Connect go to login with a return path", () => {
    useAuthStore.setState({ hydrated: true });
    wrap(<PortfolioHero profile={profile()} roleHint={null} />);
    expect(screen.getByRole("link", { name: "Hire me" })).toHaveAttribute(
      "href",
      "/login?next=%2Fc%2Friya",
    );
    expect(screen.getByRole("link", { name: /Connect/ })).toHaveAttribute(
      "href",
      "/login?next=%2Fc%2Friya",
    );
  });

  it("shows the stats strip, availability pill and verified badge", () => {
    useAuthStore.setState({ hydrated: true });
    wrap(<PortfolioHero profile={profile()} roleHint={null} />);
    expect(screen.getByText("12.4K")).toBeInTheDocument();
    expect(screen.getByText("4.7★")).toBeInTheDocument();
    expect(screen.getByText("Open to work")).toBeInTheDocument();
    expect(screen.getByTitle("Verified")).toBeInTheDocument();
  });

  it("hides follower count when the creator turned it off, and shows 'Booked till' when busy", () => {
    useAuthStore.setState({ hydrated: true });
    wrap(
      <PortfolioHero
        profile={profile({
          availability: "BUSY",
          availableFrom: "2027-01-10",
          settings: { showFollowerCounts: false, themeAccent: "primary" },
        })}
        roleHint={null}
      />,
    );
    expect(screen.queryByText("12.4K")).not.toBeInTheDocument();
    expect(screen.getByText("Booked till 10 Jan")).toBeInTheDocument();
  });

  it("the owner sees Edit portfolio instead of Hire", () => {
    useAuthStore.setState({ hydrated: true });
    wrap(
      <PortfolioHero
        profile={profile({
          viewer: { isSelf: true, role: "creator", connectionStatus: "none", canMessage: false },
        })}
        roleHint="CREATOR"
      />,
    );
    expect(screen.getByRole("link", { name: /Edit portfolio/ })).toHaveAttribute(
      "href",
      "/creator/portfolio",
    );
    expect(screen.queryByText("Hire me")).not.toBeInTheDocument();
  });

  it("the owner is detected from the session even when the server fetch was anonymous", () => {
    useAuthStore.setState({ hydrated: true });
    useAuthStore.getState().setSession("t", 900, {
      id: "u1",
      activeRole: "CREATOR",
      profiles: {
        creator: { id: "cp1", username: "riya", onboardingStep: 6, status: "ACTIVE" },
        business: null,
      },
    } as MeResponse);
    wrap(<PortfolioHero profile={profile()} roleHint="CREATOR" />);
    expect(screen.getByRole("link", { name: /Edit portfolio/ })).toBeInTheDocument();
  });

  it("a business gets a Hire button that opens the invite dialog", () => {
    useAuthStore.setState({ hydrated: true });
    useAuthStore.getState().setSession("t", 900, {
      id: "b1",
      activeRole: "BUSINESS",
      profiles: { creator: null, business: { id: "bp1" } },
    } as MeResponse);
    wrap(
      <PortfolioHero
        profile={profile({
          viewer: { isSelf: false, role: "business", connectionStatus: "none", canMessage: true },
        })}
        roleHint="BUSINESS"
      />,
    );
    expect(screen.getByRole("button", { name: "Hire me" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Message Riya Sharma" })).toBeEnabled();
  });

  it("a business without a relation sees Message disabled with the reason", () => {
    useAuthStore.setState({ hydrated: true });
    useAuthStore.getState().setSession("t", 900, {
      id: "b1",
      activeRole: "BUSINESS",
      profiles: { creator: null, business: { id: "bp1" } },
    } as MeResponse);
    wrap(
      <PortfolioHero
        profile={profile({
          viewer: { isSelf: false, role: "business", connectionStatus: "none", canMessage: false },
        })}
        roleHint="BUSINESS"
      />,
    );
    const message = screen.getByRole("button", { name: "Message Riya Sharma" });
    // aria-disabled rather than disabled, so keyboard users can still focus it and hear why.
    expect(message).toHaveAttribute("aria-disabled", "true");
    expect(message).not.toBeDisabled();
    expect(message).toHaveAccessibleDescription("Send an invite or offer first");
  });

  it("uses the role cookie before the session hydrates so nothing flashes 'log in'", () => {
    wrap(<PortfolioHero profile={profile()} roleHint="CREATOR" />);
    expect(screen.queryByRole("link", { name: "Hire me" })).not.toBeInTheDocument();
    // Connect sends the request in place (no detour to the dashboard).
    expect(screen.getByRole("button", { name: /Connect/ })).toBeEnabled();
    expect(screen.queryByRole("button", { name: /Message/ })).not.toBeInTheDocument();
  });
});
