import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { offersCopy as copy } from "./copy";
import { OfferCard } from "./offer-card";

import type { OfferView } from "@aurevia/shared";

const mutate = vi.fn();
vi.mock("@/lib/api/offers", () => ({
  useOfferAction: () => ({ mutate, isPending: false }),
}));
vi.mock("@/components/chat/message-button", () => ({
  MessageButton: ({ ariaLabel }: { ariaLabel: string }) => <button>{ariaLabel}</button>,
}));

const offer: OfferView = {
  id: "o1",
  title: "Diwali reel",
  brief: "One 30s reel.\nTwo stories.",
  deliverables: ["INSTA_REEL"],
  amountPaise: 500_000,
  deliverBy: "2026-12-30T18:29:59.000Z",
  message: "Loved your last reel!",
  status: "PENDING",
  expiresAt: "2026-12-21T18:29:59.000Z",
  respondedAt: null,
  createdAt: "2026-12-14T06:00:00.000Z",
  contractId: null,
  creator: { id: "cr1", username: "riya", displayName: "Riya", avatarUrl: null, isVerified: true },
  business: { id: "b1", name: "Spice Route", logoUrl: null, slug: "spice-route" },
};

beforeEach(() => mutate.mockClear());

describe("OfferCard", () => {
  it("business side: shows the creator, the message, the brief toggle and a withdraw confirm", () => {
    render(<OfferCard offer={offer} side="business" />);
    expect(screen.getByRole("link", { name: copy.to("Riya") })).toHaveAttribute("href", "/c/riya");
    expect(screen.getByText("Loved your last reel!")).toBeInTheDocument();
    expect(screen.getByText("₹5,000")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: copy.showBrief }));
    expect(screen.getByText(/Two stories/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: copy.hideBrief }));
    expect(screen.queryByText(/Two stories/)).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: copy.withdraw }));
    expect(screen.getByRole("dialog", { name: copy.confirm.withdrawTitle })).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole("button", { name: copy.withdraw }).at(-1)!);
    expect(mutate).toHaveBeenCalledWith({ id: "o1", action: "withdraw" }, expect.anything());
  });

  it("creator side: accept and decline, and the business link", () => {
    render(<OfferCard offer={offer} side="creator" />);
    expect(screen.getByRole("link", { name: copy.from("Spice Route") })).toHaveAttribute(
      "href",
      "/b/spice-route",
    );
    fireEvent.click(screen.getByRole("button", { name: copy.accept }));
    expect(
      screen.getByRole("dialog", { name: copy.confirm.acceptTitle("Diwali reel") }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: copy.confirm.cancel }));
    expect(screen.queryByRole("dialog")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: copy.decline }));
    fireEvent.click(screen.getAllByRole("button", { name: copy.decline }).at(-1)!);
    expect(mutate).toHaveBeenCalledWith({ id: "o1", action: "decline" }, expect.anything());
  });

  it("an accepted offer has no actions and links to its contract; withdrawn and expired show their dates", () => {
    const { unmount } = render(
      <OfferCard
        offer={{
          ...offer,
          status: "ACCEPTED",
          respondedAt: "2026-12-15T06:00:00.000Z",
          contractId: "ct1",
          message: null,
          business: { ...offer.business, slug: null },
        }}
        side="creator"
      />,
    );
    expect(screen.queryByRole("button", { name: copy.accept })).toBeNull();
    expect(screen.getByRole("link", { name: copy.openContract })).toHaveAttribute(
      "href",
      "/creator/work/ct1",
    );
    expect(screen.getByText(copy.status.ACCEPTED)).toBeInTheDocument();
    unmount();

    render(
      <OfferCard
        offer={{ ...offer, status: "WITHDRAWN", respondedAt: "2026-12-15T06:00:00.000Z" }}
        side="business"
      />,
    );
    expect(screen.getAllByText(/Withdrawn/i).length).toBeGreaterThan(1);
    render(<OfferCard offer={{ ...offer, status: "EXPIRED" }} side="business" />);
    expect(screen.getAllByText(/Expired/i).length).toBeGreaterThan(0);
  });
});
