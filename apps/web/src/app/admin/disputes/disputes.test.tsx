import { formatINR } from "@aurevia/shared";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { adminDisputesCopy as copy } from "../copy";

import AdminDisputesPage from "./page";

import type { AdminDisputeItem } from "@aurevia/shared";

const resolveMutate = vi.fn();
let items: AdminDisputeItem[] = [];

vi.mock("@/lib/api/disputes", () => ({
  useOpenDisputes: () => ({ data: { data: items, meta: {} }, isLoading: false }),
  useResolveDispute: () => ({ mutate: resolveMutate, isPending: false }),
}));

function dispute(overrides: Partial<AdminDisputeItem> = {}): AdminDisputeItem {
  return {
    id: "d1",
    contractId: "c1",
    title: "Festive reel",
    reason: "Nothing delivered by the deadline.",
    raisedBy: "BUSINESS",
    evidence: [],
    creatorName: "Riya",
    businessName: "Spice Route",
    agreedPaise: 5_000_00,
    paidPaise: 5_590_00,
    statusBefore: "ACTIVE",
    deliveries: 0,
    createdAt: "2026-12-20T09:00:00.000Z",
    ...overrides,
  };
}

describe("AdminDisputesPage", () => {
  beforeEach(() => {
    resolveMutate.mockReset();
    items = [dispute()];
  });

  it("lists an open dispute with the reason, parties and what was paid", () => {
    render(<AdminDisputesPage />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(copy.title);
    expect(screen.getByText("Festive reel")).toBeInTheDocument();
    expect(screen.getByText(copy.parties("Riya", "Spice Route"))).toBeInTheDocument();
    expect(screen.getByText("Nothing delivered by the deadline.")).toBeInTheDocument();
    expect(screen.getByText(formatINR(5_590_00))).toBeInTheDocument();
    expect(screen.getByText(/Was: In progress/)).toBeInTheDocument();
  });

  it("shows the empty state when nothing is open", () => {
    items = [];
    render(<AdminDisputesPage />);
    expect(screen.getByText(copy.empty)).toBeInTheDocument();
  });

  it("requires a note, and a UTR for a refund, before resolving", () => {
    render(<AdminDisputesPage />);
    fireEvent.click(screen.getByRole("button", { name: copy.decide }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    // Default outcome is RESUME; the note is too short.
    fireEvent.click(screen.getByRole("button", { name: copy.confirm }));
    expect(screen.getByText(copy.noteShort)).toBeInTheDocument();
    expect(resolveMutate).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText(copy.noteLabel), {
      target: { value: "No delivery was made; the full payment is returned." },
    });
    fireEvent.click(screen.getByLabelText(/Refund the business/));
    fireEvent.click(screen.getByRole("button", { name: copy.confirm }));
    expect(screen.getByText(copy.refundUtrInvalid)).toBeInTheDocument();
    expect(resolveMutate).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText(copy.refundUtrLabel), {
      target: { value: "REFUNDUTR0001" },
    });
    fireEvent.click(screen.getByRole("button", { name: copy.confirm }));
    expect(resolveMutate).toHaveBeenCalledWith(
      {
        disputeId: "d1",
        resolution: "REFUND",
        note: "No delivery was made; the full payment is returned.",
        refundUtr: "REFUNDUTR0001",
      },
      expect.anything(),
    );
  });

  it("sends a plain RESUME without a UTR", () => {
    render(<AdminDisputesPage />);
    fireEvent.click(screen.getByRole("button", { name: copy.decide }));
    fireEvent.change(screen.getByLabelText(copy.noteLabel), {
      target: { value: "Both sides agreed a new delivery date." },
    });
    fireEvent.click(screen.getByRole("button", { name: copy.confirm }));
    expect(resolveMutate).toHaveBeenCalledWith(
      { disputeId: "d1", resolution: "RESUME", note: "Both sides agreed a new delivery date." },
      expect.anything(),
    );
  });

  it("disables the refund outcome when no verified payment exists", () => {
    items = [dispute({ paidPaise: null })];
    render(<AdminDisputesPage />);
    expect(screen.getByText(copy.notPaid)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: copy.decide }));
    expect(screen.getByLabelText(/Refund the business/)).toBeDisabled();
  });
});
