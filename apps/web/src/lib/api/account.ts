import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/api/client";
import { logout } from "@/lib/auth/session";
import { useAuthStore } from "@/stores/auth-store";

import type {
  ApiSuccess,
  BusinessDeletionStatus,
  DeleteBusinessInput,
  EmailChangeRequested,
  MeResponse,
} from "@aurevia/shared";

/** Settings → Account, sessions and business deletion. */

/** Re-read the signed-in user into the store (after a change elsewhere, e.g. delete/restore). */
export async function refreshMe(): Promise<MeResponse> {
  const me = await api<ApiSuccess<MeResponse>>("/auth/me", { auth: true });
  useAuthStore.getState().setUser(me.data);
  return me.data;
}

export function useUpdateName() {
  return useMutation({
    mutationFn: (name: string) =>
      api<ApiSuccess<MeResponse>>("/auth/me", { method: "PATCH", auth: true, body: { name } }),
    onSuccess: (response) => useAuthStore.getState().setUser(response.data),
  });
}

/** Mails a 6-digit code to the new address; nothing is saved yet. */
export function useRequestEmailChange() {
  return useMutation({
    mutationFn: (email: string) =>
      api<ApiSuccess<EmailChangeRequested>>("/auth/me/email", {
        method: "POST",
        auth: true,
        body: { email },
      }),
  });
}

export function useVerifyEmailChange() {
  return useMutation({
    mutationFn: (code: string) =>
      api<ApiSuccess<MeResponse>>("/auth/me/email/verify", {
        method: "POST",
        auth: true,
        body: { code },
      }),
    onSuccess: (response) => useAuthStore.getState().setUser(response.data),
  });
}

/** Revoke every session (this device included), then clear this tab. */
export async function logoutEverywhere(): Promise<void> {
  await api<ApiSuccess<{ loggedOut: true }>>("/auth/logout-all", { method: "POST", auth: true });
  await logout();
}

const deletionKey = ["business", "deletion"] as const;

/** Can this business be deleted (blockers), or when was it deleted and until when can it return. */
export function useBusinessDeletion() {
  return useQuery({
    queryKey: deletionKey,
    queryFn: () =>
      api<ApiSuccess<BusinessDeletionStatus>>("/businesses/me/deletion", { auth: true }),
    select: (response) => response.data,
    retry: false,
  });
}

export function useDeleteBusiness() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: DeleteBusinessInput) =>
      api<ApiSuccess<BusinessDeletionStatus>>("/businesses/me", {
        method: "DELETE",
        auth: true,
        body: input,
      }),
    onSuccess: async (response) => {
      queryClient.setQueryData(deletionKey, response);
      await refreshMe();
    },
  });
}

export function useRestoreBusiness() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () =>
      api<ApiSuccess<BusinessDeletionStatus>>("/businesses/me/restore", {
        method: "POST",
        auth: true,
      }),
    onSuccess: async () => {
      // Everything cached while deleted (404s) is stale now.
      queryClient.clear();
      await refreshMe();
    },
  });
}
