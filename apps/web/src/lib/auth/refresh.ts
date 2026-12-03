import { useAuthStore } from "@/stores/auth-store";

import { withCsrfHeader } from "./csrf-client";

export interface RefreshedTokens {
  accessToken: string;
  accessTokenExpiresIn: number;
}

interface RefreshEnvelope {
  success: boolean;
  data?: RefreshedTokens;
}

/**
 * `POST /api/auth/refresh` — same-origin Next route, reads the httpOnly
 * refresh cookie, never a body. Updates the store's token in place (keeping
 * whatever `user` is already there) and clears the session entirely when the
 * cookie is missing (204), expired, or reused. Used both by the cold-boot
 * bootstrap (`session.ts`) and by `api()`'s one-shot retry on a 401.
 */
export async function refreshAccessToken(): Promise<RefreshedTokens | null> {
  try {
    const response = await fetch("/api/auth/refresh", {
      method: "POST",
      credentials: "include",
      headers: withCsrfHeader(),
    });
    // 204: no refresh cookie, i.e. signed out.
    if (!response.ok || response.status === 204) {
      useAuthStore.getState().clearSession();
      return null;
    }

    const body = (await response.json()) as RefreshEnvelope;
    if (!body.success || !body.data) {
      useAuthStore.getState().clearSession();
      return null;
    }

    const current = useAuthStore.getState().session;
    if (current) {
      useAuthStore
        .getState()
        .setSession(body.data.accessToken, body.data.accessTokenExpiresIn, current.user);
    }
    return body.data;
  } catch {
    return null;
  }
}
