import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/api/client";

import { queryKeys } from "./query-keys";
import { toQueryString } from "./query-string";

import type {
  ApiSuccess,
  NotificationPreferencesInput,
  NotificationPreferencesView,
  NotificationView,
  PaginatedResponse,
  UnreadCountResponse,
} from "@aurevia/shared";

export function useUnreadCount() {
  return useQuery({
    queryKey: queryKeys.notifications.unreadCount,
    queryFn: () =>
      api<ApiSuccess<UnreadCountResponse>>("/notifications/unread-count", { auth: true }),
    select: (response) => response.data.count,
    // The bell badge is worth polling for — cheap endpoint, no socket event for it yet.
    refetchInterval: 60_000,
  });
}

export function useNotifications(unreadOnly: boolean) {
  return useQuery({
    queryKey: queryKeys.notifications.list(unreadOnly),
    queryFn: () =>
      api<PaginatedResponse<NotificationView>>(
        `/notifications${toQueryString({ unread: unreadOnly || undefined, limit: 50 })}`,
        { auth: true },
      ),
  });
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      api<ApiSuccess<null>>(`/notifications/${id}/read`, { method: "POST", auth: true }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.notifications.all });
      // Business sidebar badges come from the dashboard stats.
      void queryClient.invalidateQueries({ queryKey: queryKeys.business.dashboard });
    },
  });
}

export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () =>
      api<ApiSuccess<null>>("/notifications/read-all", { method: "POST", auth: true }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.notifications.all });
      // Business sidebar badges come from the dashboard stats.
      void queryClient.invalidateQueries({ queryKey: queryKeys.business.dashboard });
    },
  });
}

export function useNotificationPreferences() {
  return useQuery({
    queryKey: queryKeys.notifications.preferences,
    queryFn: () =>
      api<ApiSuccess<NotificationPreferencesView>>("/me/notification-preferences", {
        auth: true,
      }),
    select: (response) => response.data,
  });
}

export function useSetNotificationPreferences() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: NotificationPreferencesInput) =>
      api<ApiSuccess<NotificationPreferencesView>>("/me/notification-preferences", {
        method: "PUT",
        auth: true,
        body: input,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.notifications.preferences });
    },
  });
}
