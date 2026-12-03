import { create } from "zustand";
import { devtools } from "zustand/middleware";

import { setRoleCookie } from "@/lib/auth/role-cookie";

import type { MeResponse } from "@aurevia/shared";

/**
 * The signed-in session. Deliberately **not** persisted (no `persist`
 * middleware, no localStorage): the access token lives in memory only, per
 * `lib/auth/cookies.ts`'s rule, so a reload always starts from `hydrated:
 * false` and asks `/api/auth/refresh` again (see `components/auth/session-boot.tsx`).
 */
export interface AuthSession {
  accessToken: string;
  /** ms epoch; refresh proactively a little before this, not only on a 401. */
  expiresAt: number;
  user: MeResponse;
}

export interface AuthState {
  session: AuthSession | null;
  /** True once the first silent-refresh attempt after page load has settled. */
  hydrated: boolean;
  setSession: (accessToken: string, accessTokenExpiresIn: number, user: MeResponse) => void;
  setUser: (user: MeResponse) => void;
  clearSession: () => void;
  setHydrated: () => void;
}

export const useAuthStore = create<AuthState>()(
  devtools(
    (set) => ({
      session: null,
      hydrated: false,
      setSession: (accessToken, accessTokenExpiresIn, user) =>
        set(
          { session: { accessToken, expiresAt: Date.now() + accessTokenExpiresIn * 1000, user } },
          false,
          "auth/setSession",
        ),
      setUser: (user) =>
        set(
          (state) => (state.session ? { session: { ...state.session, user } } : state),
          false,
          "auth/setUser",
        ),
      clearSession: () => set({ session: null }, false, "auth/clearSession"),
      setHydrated: () => set({ hydrated: true }, false, "auth/setHydrated"),
    }),
    { name: "auth-store", enabled: process.env.NODE_ENV !== "production" },
  ),
);

/** Read the token outside React (e.g. from the plain `api()` fetch wrapper). */
export function getAccessToken(): string | null {
  return useAuthStore.getState().session?.accessToken ?? null;
}

// Keep the UX-hint role cookie in sync with the session, from the one place the
// session actually changes, so no call site can forget to set or clear it.
if (typeof window !== "undefined") {
  useAuthStore.subscribe((state, prev) => {
    const role = state.session?.user.activeRole ?? null;
    const prevRole = prev.session?.user.activeRole ?? null;
    if (role !== prevRole) setRoleCookie(role);
  });
}
