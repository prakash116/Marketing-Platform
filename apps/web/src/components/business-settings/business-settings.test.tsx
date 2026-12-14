import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ApiError } from "@/lib/api/client";

import { DeleteSection } from "./delete-section";
import { EmailDialog } from "./email-dialog";

import type { BusinessDeletionStatus } from "@aurevia/shared";

const replace = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace }),
  usePathname: () => "/business/settings",
}));

type Callbacks = { onSuccess?: (response: unknown) => void; onError?: (error: unknown) => void };
const requestMutate = vi.fn();
const verifyMutate = vi.fn();
const deleteMutate = vi.fn();
let deletion: BusinessDeletionStatus;

vi.mock("@/lib/api/account", () => ({
  useRequestEmailChange: () => ({ mutate: requestMutate, isPending: false }),
  useVerifyEmailChange: () => ({ mutate: verifyMutate, isPending: false }),
  useBusinessDeletion: () => ({
    data: deletion,
    isPending: false,
    isError: false,
    refetch: vi.fn(),
  }),
  useDeleteBusiness: () => ({ mutate: deleteMutate, isPending: false }),
}));

const clearBlockers = { jobsWithHires: 0, activeContracts: 0, pendingPayments: 0 };

beforeEach(() => {
  // OtpInput checks prefers-reduced-motion; "reduce" also skips the Web Animations jsdom lacks.
  window.matchMedia = vi.fn().mockReturnValue({ matches: true });
  requestMutate.mockReset();
  verifyMutate.mockReset();
  deleteMutate.mockReset();
  replace.mockReset();
  deletion = { canDelete: true, blockers: clearBlockers, deletedAt: null, restoreBy: null };
});

describe("EmailDialog", () => {
  it("rejects a malformed email without calling the API", () => {
    render(<EmailDialog open onOpenChange={vi.fn()} current={null} />);
    fireEvent.change(screen.getByLabelText("Email address"), { target: { value: "nope" } });
    fireEvent.click(screen.getByRole("button", { name: "Send code" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Enter a valid email address.");
    expect(requestMutate).not.toHaveBeenCalled();
  });

  it("sends a code, then verifies it once six digits are typed", () => {
    const onOpenChange = vi.fn();
    render(<EmailDialog open onOpenChange={onOpenChange} current="old@shop.in" />);
    expect(screen.getByRole("dialog", { name: "Change your email" })).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Email address"), {
      target: { value: "  New@Shop.in " },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send code" }));
    expect(requestMutate).toHaveBeenCalledWith("new@shop.in", expect.anything());
    const sent = requestMutate.mock.calls[0]![1] as Callbacks;
    act(() =>
      sent.onSuccess?.({
        data: { email: "new@shop.in", expiresInSeconds: 600, resendInSeconds: 60 },
      }),
    );

    expect(screen.getByText(/We sent a code to new@shop.in/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Resend in/ })).toBeDisabled();

    fireEvent.paste(screen.getByLabelText(/Digit 1/), {
      clipboardData: { getData: () => "123456" },
    });
    expect(verifyMutate).toHaveBeenCalledWith("123456", expect.anything());
    const verified = verifyMutate.mock.calls[0]![1] as Callbacks;
    act(() =>
      verified.onError?.(
        new ApiError("Incorrect code", 400, "EMAIL_CODE_INVALID", { attemptsLeft: 3 }),
      ),
    );
    expect(screen.getByText("Incorrect code. 3 tries left.")).toBeInTheDocument();
  });

  it("explains a taken email on the first step", () => {
    render(<EmailDialog open onOpenChange={vi.fn()} current={null} />);
    fireEvent.change(screen.getByLabelText("Email address"), {
      target: { value: "taken@shop.in" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send code" }));
    const sent = requestMutate.mock.calls[0]![1] as Callbacks;
    act(() => sent.onError?.(new ApiError("taken", 409, "EMAIL_TAKEN")));
    expect(screen.getByRole("alert")).toHaveTextContent(
      "That email is already used by another Aurevia account.",
    );
  });
});

describe("DeleteSection", () => {
  it("lists what blocks deletion with links instead of a delete button", () => {
    deletion = {
      canDelete: false,
      blockers: { jobsWithHires: 0, activeContracts: 2, pendingPayments: 1 },
      deletedAt: null,
      restoreBy: null,
    };
    render(<DeleteSection />);
    expect(screen.getByText("2 active contracts")).toBeInTheDocument();
    expect(screen.getByText("1 payment is waiting for verification")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /View contracts/ })).toHaveAttribute(
      "href",
      "/business/contracts",
    );
    expect(screen.queryByRole("button", { name: "Delete business account" })).toBeNull();
  });

  it("only deletes after the confirm word is typed, then opens the restore screen", () => {
    render(<DeleteSection />);
    fireEvent.click(screen.getByRole("button", { name: "Delete business account" }));
    const confirm = screen.getByRole("button", { name: "Delete business" });
    expect(confirm).toBeDisabled();

    fireEvent.change(screen.getByLabelText("Why are you leaving? (optional)"), {
      target: { value: " Closing the shop " },
    });
    fireEvent.change(screen.getByLabelText("Type DELETE to confirm"), {
      target: { value: "delete" },
    });
    expect(confirm).toBeEnabled();
    fireEvent.click(confirm);

    expect(deleteMutate).toHaveBeenCalledWith({ reason: "Closing the shop" }, expect.anything());
    const callbacks = deleteMutate.mock.calls[0]![1] as Callbacks;
    act(() => callbacks.onSuccess?.({}));
    expect(replace).toHaveBeenCalledWith("/business/restore");
  });
});
