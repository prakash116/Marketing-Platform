import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { CodeStep } from "./code-step";
import { PhoneStep } from "./phone-step";

import type { ReactNode } from "react";

const session = vi.hoisted(() => ({
  sendOtp: vi.fn(),
  verifyOtp: vi.fn(),
}));

vi.mock("@/lib/auth/session", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  sendOtp: session.sendOtp,
  verifyOtp: session.verifyOtp,
}));

function withQuery(ui: ReactNode) {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

beforeAll(() => {
  // jsdom has no matchMedia; the OTP input reads prefers-reduced-motion.
  window.matchMedia = ((query: string) => ({
    matches: true,
    media: query,
  })) as typeof window.matchMedia;
});

beforeEach(() => {
  session.sendOtp.mockReset();
  session.verifyOtp.mockReset();
});

describe("PhoneStep", () => {
  it("keeps Get OTP disabled until the number is valid", async () => {
    const user = userEvent.setup();
    withQuery(<PhoneStep mode="login" initialPhone="" onSent={vi.fn()} />);

    const button = screen.getByRole("button", { name: "Get OTP" });
    expect(button).toBeDisabled();
    await user.type(screen.getByRole("textbox", { name: "Mobile number" }), "8100000001");
    expect(button).toBeEnabled();
  });

  it("sends the code with +91 and hands the bare number on", async () => {
    session.sendOtp.mockResolvedValue({ resendInSeconds: 30, expiresInSeconds: 300 });
    const onSent = vi.fn();
    const user = userEvent.setup();
    withQuery(<PhoneStep mode="login" initialPhone="8100000001" onSent={onSent} />);

    await user.click(screen.getByRole("button", { name: "Get OTP" }));

    expect(session.sendOtp).toHaveBeenCalledWith("+918100000001");
    await waitFor(() => {
      expect(onSent).toHaveBeenCalledWith("8100000001");
    });
  });

  it("shows the error and lets the user retry after a failed send", async () => {
    session.sendOtp
      .mockRejectedValueOnce(new Error("Too many codes requested for this number"))
      .mockResolvedValueOnce({ resendInSeconds: 30, expiresInSeconds: 300 });
    const user = userEvent.setup();
    withQuery(<PhoneStep mode="login" initialPhone="8100000001" onSent={vi.fn()} />);

    await user.click(screen.getByRole("button", { name: "Get OTP" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Too many codes requested for this number",
    );

    await user.click(screen.getByRole("button", { name: "Get OTP" }));
    await waitFor(() => {
      expect(session.sendOtp).toHaveBeenCalledTimes(2);
    });
  });

  it("shows the sign-up copy in signup mode", () => {
    withQuery(<PhoneStep mode="signup" initialPhone="" onSent={vi.fn()} />);
    expect(screen.getByRole("heading", { name: "Create your free account" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Continue" })).toBeDisabled();
  });
});

describe("CodeStep", () => {
  it("auto-submits six digits and reports the verified session", async () => {
    const result = { accessToken: "t", accessTokenExpiresIn: 900, user: { id: "u1" } };
    session.verifyOtp.mockResolvedValue(result);
    const onVerified = vi.fn();
    const user = userEvent.setup();
    withQuery(<CodeStep phone="8100000001" onChangeNumber={vi.fn()} onVerified={onVerified} />);

    expect(screen.getByText(/\+91 81000 00001/)).toBeVisible();
    await user.click(screen.getByRole("textbox", { name: "Digit 1" }));
    await user.keyboard("123456");

    expect(session.verifyOtp).toHaveBeenCalledWith("+918100000001", "123456");
    await waitFor(
      () => {
        expect(onVerified).toHaveBeenCalledWith(result);
      },
      { timeout: 3000 },
    );
  });

  it("marks a wrong code as an error and allows another attempt", async () => {
    session.verifyOtp.mockRejectedValue(new Error("Invalid code"));
    const user = userEvent.setup();
    withQuery(<CodeStep phone="8100000001" onChangeNumber={vi.fn()} onVerified={vi.fn()} />);

    await user.click(screen.getByRole("textbox", { name: "Digit 1" }));
    await user.keyboard("000000");
    await waitFor(() => {
      expect(session.verifyOtp).toHaveBeenCalledTimes(1);
    });
    expect(screen.getByRole("group", { name: "6-digit code" })).toBeVisible();
  });

  it("goes back when the user changes the number", async () => {
    const onChangeNumber = vi.fn();
    const user = userEvent.setup();
    withQuery(<CodeStep phone="8100000001" onChangeNumber={onChangeNumber} onVerified={vi.fn()} />);

    await user.click(screen.getByRole("button", { name: "Change number" }));
    expect(onChangeNumber).toHaveBeenCalled();
  });
});
