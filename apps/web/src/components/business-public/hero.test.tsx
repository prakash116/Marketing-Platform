import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { businessPageCopy as copy } from "./copy";
import { bareProfile, fullProfile } from "./fixtures";
import { BusinessHero } from "./hero";

import type { BusinessPageRole } from "./use-business-viewer";

vi.setConfig({ testTimeout: 30_000 });

let role: BusinessPageRole = "anonymous";
vi.mock("./use-business-viewer", () => ({
  useBusinessViewer: () => ({
    role,
    viewer: { isSelf: false, role, connectionStatus: "none", canMessage: false },
    loginNext: "/login?next=%2Fb%2Fspice-route",
  }),
}));
vi.mock("@/components/chat/message-button", () => ({
  MessageButton: ({ ariaLabel }: { ariaLabel: string }) => <button>{ariaLabel}</button>,
}));
vi.mock("@/components/connections/connect-button", () => ({
  ConnectButton: ({ name }: { name: string }) => <button>connect:{name}</button>,
}));
vi.mock("@/components/portfolio/share-menu", () => ({
  ShareMenu: ({ url }: { url: string }) => <button>share:{url}</button>,
}));

describe("BusinessHero", () => {
  it("anonymous: login links for connect and message, plus profile facts and stats", () => {
    role = "anonymous";
    render(<BusinessHero profile={fullProfile} roleHint={null} />);
    expect(screen.getByRole("link", { name: copy.actions.connect })).toHaveAttribute(
      "href",
      "/login?next=%2Fb%2Fspice-route",
    );
    expect(screen.getByRole("link", { name: copy.actions.message })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: copy.actions.viewJobs })).toHaveAttribute(
      "href",
      "#open-jobs",
    );
    expect(screen.getByRole("img", { name: copy.coverAlt })).toBeInTheDocument();
    expect(screen.getByText(copy.verified)).toBeInTheDocument();
    expect(screen.getByText("Jaipur's favourite thali")).toBeInTheDocument();
    expect(screen.getByText(/Jaipur, Rajasthan/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /spiceroute\.in\/menu/ })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Instagram: @spiceroute/ })).toHaveAttribute(
      "href",
      "https://instagram.com/spiceroute",
    );
    expect(screen.getByRole("link", { name: /^X:/ })).toBeInTheDocument();
    const stats = screen.getByLabelText(copy.stats.label);
    expect(stats).toHaveTextContent(copy.stats.reviews(3));
    expect(stats).toHaveTextContent("4.6");
    expect(stats).toHaveTextContent("2015");
    expect(stats).toHaveTextContent("2–10");
  });

  it("self: edit profile only; business: connect only; creator: connect + message", () => {
    role = "self";
    const { unmount } = render(<BusinessHero profile={fullProfile} roleHint="BUSINESS" />);
    expect(screen.getByRole("link", { name: copy.actions.editProfile })).toHaveAttribute(
      "href",
      "/business/profile",
    );
    expect(screen.queryByRole("link", { name: copy.actions.viewJobs })).toBeNull();
    unmount();

    role = "business";
    const second = render(<BusinessHero profile={fullProfile} roleHint="BUSINESS" />);
    expect(screen.getByRole("button", { name: "connect:Spice Route" })).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: copy.actions.messageNamed("Spice Route") }),
    ).toBeNull();
    second.unmount();

    role = "creator";
    render(<BusinessHero profile={fullProfile} roleHint="CREATOR" />);
    expect(
      screen.getByRole("button", { name: copy.actions.messageNamed("Spice Route") }),
    ).toBeInTheDocument();
  });

  it("bare profile: initial instead of logo, no badge, 'New' rating and no jobs link", () => {
    role = "anonymous";
    render(<BusinessHero profile={bareProfile} roleHint={null} />);
    expect(screen.queryByRole("img", { name: copy.coverAlt })).toBeNull();
    expect(screen.getByText("S")).toBeInTheDocument();
    expect(screen.queryByText(copy.verified)).toBeNull();
    expect(screen.queryByRole("link", { name: copy.actions.viewJobs })).toBeNull();
    const stats = screen.getByLabelText(copy.stats.label);
    expect(stats).toHaveTextContent(copy.stats.noRating);
    expect(stats).not.toHaveTextContent(copy.stats.jobsPosted);
  });
});
