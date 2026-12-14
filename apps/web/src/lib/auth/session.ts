import { ApiError, api } from "@/lib/api/client";
import { getQueryClient } from "@/lib/query-client";
import { disconnectRealtimeSocket } from "@/lib/realtime/socket";
import { useAuthStore } from "@/stores/auth-store";

import { withCsrfHeader } from "./csrf-client";
import { refreshAccessToken } from "./refresh";

import type {
  ApiSuccess,
  MeResponse,
  RoleChangeResponse,
  SendOtpResponse,
  UserRole,
  VerifyOtpResponse,
} from "@aurevia/shared";

/**
 * The real auth flow, replacing `mocks/auth.ts`. `sendOtp`/`verifyOtp`/`logout`
 * go through the `/api/auth/*` Next.js route handlers (httpOnly refresh
 * cookie + CSRF double-submit — see `lib/auth/proxy-to-api.ts` on the server
 * side). Everything else (`me`, `roles`, `active-role`) is a plain bearer
 * call straight to the NestJS API via `api()`.
 */

type AuthRouteEnvelope<T> =
  { success: true; data: T } | { success: false; error: { code: string; message: string } };

async function callAuthRoute<T>(path: string, body: unknown): Promise<T> {
  const response = await fetch(path, {
    method: "POST",
    credentials: "include",
    headers: withCsrfHeader({ "Content-Type": "application/json" }),
    body: JSON.stringify(body),
  });
  const payload = (await response.json().catch(() => undefined)) as
    AuthRouteEnvelope<T> | undefined;

  if (!response.ok || !payload || !payload.success) {
    const failure = payload && !payload.success ? payload.error : undefined;
    throw new ApiError(
      failure?.message ?? "Something went wrong. Please try again.",
      response.status,
      failure?.code,
    );
  }
  return payload.data;
}

export function sendOtp(phone: string): Promise<SendOtpResponse> {
  return callAuthRoute<SendOtpResponse>("/api/auth/otp", { phone });
}

export async function verifyOtp(phone: string, code: string): Promise<VerifyOtpResponse> {
  const result = await callAuthRoute<VerifyOtpResponse>("/api/auth/verify", { phone, code });
  useAuthStore.getState().setSession(result.accessToken, result.accessTokenExpiresIn, result.user);
  return result;
}

export async function logout(): Promise<void> {
  const accessToken = useAuthStore.getState().session?.accessToken;
  useAuthStore.getState().clearSession();
  disconnectRealtimeSocket();
  // Drop every cached response: the next account in this tab must never see this one's data.
  getQueryClient().clear();
  try {
    await callAuthRoute<{ loggedOut: true }>("/api/auth/logout", { accessToken });
  } catch {
    // The user is logged out locally either way — see the route handler's own comment.
  }
}

/**
 * Cold boot: ask the httpOnly refresh cookie for a fresh access token, then
 * load the user. Called once from `SessionBoot` on mount. An anonymous
 * visitor (no cookie, or an expired/reused one) is not an error — the store
 * just stays `session: null`.
 */
export async function bootstrapSession(): Promise<void> {
  const tokens = await refreshAccessToken();
  if (!tokens) {
    useAuthStore.getState().setHydrated();
    return;
  }
  try {
    const me = await api<ApiSuccess<MeResponse>>("/auth/me", {
      headers: { Authorization: `Bearer ${tokens.accessToken}` },
    });
    useAuthStore.getState().setSession(tokens.accessToken, tokens.accessTokenExpiresIn, me.data);
  } catch {
    useAuthStore.getState().clearSession();
  } finally {
    useAuthStore.getState().setHydrated();
  }
}

/** Give the signed-in user CREATOR or BUSINESS and switch to it — one call does both. */
export async function addRole(role: UserRole): Promise<RoleChangeResponse> {
  const result = await api<ApiSuccess<RoleChangeResponse>>("/auth/roles", {
    method: "POST",
    body: { role },
    auth: true,
  });
  useAuthStore
    .getState()
    .setSession(result.data.accessToken, result.data.accessTokenExpiresIn, result.data.user);
  return result.data;
}

/** Switch between roles the user already has. */
export async function switchActiveRole(role: UserRole): Promise<RoleChangeResponse> {
  const result = await api<ApiSuccess<RoleChangeResponse>>("/auth/active-role", {
    method: "POST",
    body: { role },
    auth: true,
  });
  useAuthStore
    .getState()
    .setSession(result.data.accessToken, result.data.accessTokenExpiresIn, result.data.user);
  return result.data;
}
