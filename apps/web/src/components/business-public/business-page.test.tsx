import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useAuthStore } from "@/stores/auth-store";

import { BusinessFooterCta, BusinessMobileBar } from "./actions";
import { BusinessHero } from "./hero";
import { businessSections } from "./section-model";
import { BusinessSections } from "./sections";

import type { MeResponse, PublicBusinessProfile } from "@aurevia/shared";
import type { ReactNode } from "react";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));

function profile(over: Partial<PublicBusinessProfile> = {}): PublicBusinessProfile {
  return {
    id: "bp1",
    slug: "spice-route",
    businessName: "Spice Route",
    accountType: "BUSINESS",
    accountTypeLabel: "Business",
    logoUrl: null,
    coverUrl: null,
    tagline: "Regional plates",
    about: "We cook.",
    category: "Food & Restaurants",
    city: { name: "Delhi", state: "Delhi" },
    website: "https://www.spice.example.in/",
    socials: { instagram: "@spiceroute", youtube: "javascript:alert(1)" },
    foundedYear: 2012,
    teamSize: null,
    teamSizeLabel: "2–10",
    languages: ["en", "hi"],
    isVerified: true,
    stats: { jobsPosted: 3, creatorsHired: 5, rating: { average: 4.5, count: 2 } },
    openJobs: [
      {
        id: "cjob1",
        title: "Menu launch reel",
        budgetMinPaise: 150_000,
        budgetMaxPaise: 300_000,
        deliverables: ["INSTAGRAM_REEL"],
        applyBy: "2026-12-25T00:00:00.000Z",
        cityName: null,
      },
    ],
    collaborations: [],
    reviews: [],
    connections: 0,
    connectionsPreview: [],
    sections: { openJobs: true, collaborations: true, connections: true, stats: true },
    viewer: { isSelf: false, role: "anonymous", connectionStatus: "none", canMessage: false },
    ...over,
  };
}

function wrap(ui: ReactNode) {
  return render(<QueryClientProvider client={new QueryClient()}>{ui}</QueryClientProvider>);
}

function signIn(role: "CREATOR" | "BUSINESS", businessId: string | null = null) {
  useAuthStore.setState({ hydrated: true });
  useAuthStore.getState().setSession("t", 900, {
    id: "u1",
    activeRole: role,
    profiles: { creator: null, business: businessId ? { id: businessId } : null },
  } as MeResponse);
}

afterEach(() => {
  useAuthStore.setState({ session: null, hydrated: false });
});

describe("BusinessHero", () => {
  it("logged out: Connect and Message go to login with a return path", () => {
    useAuthStore.setState({ hydrated: true });
    wrap(<BusinessHero profile={profile()} roleHint={null} />);
    for (const name of [/Connect/, /Message/]) {
      expect(screen.getByRole("link", { name })).toHaveAttribute(
        "href",
        "/login?next=%2Fb%2Fspice-route",
      );
    }
    expect(screen.getByRole("link", { name: /View open jobs/ })).toHaveAttribute(
      "href",
      "#open-jobs",
    );
  });

  it("shows identity, stats and only safe social links", () => {
    useAuthStore.setState({ hydrated: true });
    wrap(<BusinessHero profile={profile()} roleHint={null} />);
    expect(screen.getByTitle("Verified")).toBeInTheDocument();
    expect(screen.getByText("Business")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /spice.example.in/ })).toHaveAttribute(
      "href",
      "https://www.spice.example.in/",
    );
    expect(screen.getByRole("link", { name: /Instagram/ })).toHaveAttribute(
      "href",
      "https://instagram.com/spiceroute",
    );
    // A stored value that is neither a handle nor an http(s) link is dropped.
    expect(screen.queryByRole("link", { name: /YouTube/ })).not.toBeInTheDocument();
    const stats = screen.getByLabelText("Business stats");
    expect(within(stats).getByText("Jobs posted")).toBeInTheDocument();
    expect(within(stats).getByText("4.5")).toBeInTheDocument();
  });

  it("leaves out stats and connections the owner hid", () => {
    useAuthStore.setState({ hydrated: true });
    wrap(
      <BusinessHero
        profile={profile({
          sections: { openJobs: true, collaborations: true, connections: false, stats: false },
        })}
        roleHint={null}
      />,
    );
    const stats = screen.getByLabelText("Business stats");
    expect(within(stats).queryByText("Jobs posted")).not.toBeInTheDocument();
    expect(within(stats).queryByText("Connections")).not.toBeInTheDocument();
  });

  it("a creator gets Connect and a locked Message until they apply or connect", () => {
    signIn("CREATOR");
    wrap(<BusinessHero profile={profile()} roleHint="CREATOR" />);
    expect(screen.getByRole("button", { name: /Connect/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Message Spice Route" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
  });

  it("the owner (matched by business id) sees Edit profile and no Connect", () => {
    signIn("BUSINESS", "bp1");
    wrap(<BusinessHero profile={profile()} roleHint="BUSINESS" />);
    expect(screen.getByRole("link", { name: /Edit profile/ })).toHaveAttribute(
      "href",
      "/business/profile",
    );
    expect(screen.queryByRole("button", { name: /Connect/ })).not.toBeInTheDocument();
  });

  it("another business can connect but not message or apply", () => {
    signIn("BUSINESS", "bp-other");
    wrap(<BusinessHero profile={profile()} roleHint="BUSINESS" />);
    expect(screen.getByRole("button", { name: /Connect/ })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Message/ })).not.toBeInTheDocument();
    expect(screen.queryByText("View open jobs")).not.toBeInTheDocument();
  });
});

describe("Business page sections", () => {
  it("drops hidden sections and empty collaborations/connections", () => {
    expect(businessSections(profile())).toEqual(["about", "openJobs", "reviews"]);
    expect(
      businessSections(
        profile({
          connections: 2,
          collaborations: [
            {
              creator: { name: "Vikram", username: "vikram", avatarUrl: null },
              title: "Reel",
              completedAt: "2026-12-01T00:00:00.000Z",
            },
          ],
          sections: { openJobs: false, collaborations: true, connections: true, stats: true },
        }),
      ),
    ).toEqual(["about", "collaborations", "reviews", "connections"]);
  });

  it("open job cards link to the public job page with budget and language labels", () => {
    wrap(<BusinessSections profile={profile()} keys={["about", "openJobs"]} />);
    expect(screen.getByRole("link", { name: "View job: Menu launch reel" })).toHaveAttribute(
      "href",
      "/jobs/cjob1-menu-launch-reel",
    );
    expect(screen.getByText("₹1,500 – ₹3,000")).toBeInTheDocument();
    expect(screen.getByText("Remote")).toBeInTheDocument();
    expect(screen.getByText(/English · Hindi/)).toBeInTheDocument();
  });

  it("collaborators link to their portfolio", () => {
    wrap(
      <BusinessSections
        profile={profile({
          collaborations: [
            {
              creator: { name: "Vikram", username: "vikram", avatarUrl: null },
              title: "Reel",
              completedAt: "2026-12-01T00:00:00.000Z",
            },
          ],
        })}
        keys={["collaborations"]}
      />,
    );
    expect(screen.getByRole("link", { name: "View Vikram" })).toHaveAttribute("href", "/c/vikram");
  });
});

describe("Footer CTA and mobile bar", () => {
  it("are owner-aware", () => {
    signIn("BUSINESS", "bp1");
    wrap(
      <>
        <BusinessFooterCta profile={profile()} roleHint="BUSINESS" />
        <BusinessMobileBar profile={profile()} roleHint="BUSINESS" />
      </>,
    );
    expect(screen.getByText("This is how creators see your business")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Post a job/ })).toHaveAttribute(
      "href",
      "/business/jobs/new",
    );
    // The mobile bar is hidden for the owner, so "Message" appears nowhere.
    expect(screen.queryByText("Message")).not.toBeInTheDocument();
  });
});
