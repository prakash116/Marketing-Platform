import { UserRole } from "@aurevia/shared";
import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { setRoleCookie } from "@/lib/auth/role-cookie";
import { useAuthStore } from "@/stores/auth-store";

import { AuthSwitch } from "./auth-switch";

import type { MeResponse } from "@aurevia/shared";

vi.mock("@/lib/api/creator", () => ({ useCreatorMe: () => ({ data: undefined }) }));

const renderSwitch = () =>
  render(
    <AuthSwitch variant="icon">
      <a href="/login">Login</a>
    </AuthSwitch>,
  );

afterEach(() => {
  useAuthStore.setState({ session: null, hydrated: false });
  setRoleCookie(null);
});

describe("AuthSwitch", () => {
  it("shows Login to a signed-out visitor", () => {
    useAuthStore.setState({ hydrated: true });
    renderSwitch();
    expect(screen.getByRole("link", { name: "Login" })).toBeInTheDocument();
  });

  it.each([
    [UserRole.CREATOR, "/creator"],
    [UserRole.BUSINESS, "/business"],
  ])("replaces Login with a link to the %s dashboard", (role, href) => {
    useAuthStore.setState({ hydrated: true });
    useAuthStore.getState().setSession("token", 900, { activeRole: role } as MeResponse);
    renderSwitch();
    expect(screen.queryByRole("link", { name: "Login" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Open dashboard" })).toHaveAttribute("href", href);
  });

  it("uses the role cookie while the session is loading, and drops it if there is none", () => {
    setRoleCookie(UserRole.CREATOR);
    const { rerender } = renderSwitch();
    expect(screen.getByRole("link", { name: "Open dashboard" })).toBeInTheDocument();

    useAuthStore.setState({ hydrated: true });
    rerender(
      <AuthSwitch variant="icon">
        <a href="/login">Login</a>
      </AuthSwitch>,
    );
    expect(screen.getByRole("link", { name: "Login" })).toBeInTheDocument();
  });
});
