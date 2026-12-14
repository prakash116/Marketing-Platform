"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";

import { queryKeys } from "@/lib/api/query-keys";

import { getRealtimeSocket } from "./socket";

/** Server events after which the nav badges (unread, pending counts) may have changed. */
const COUNTER_EVENTS = ["notification:new", "unread:update", "message:new"] as const;

/**
 * Keeps the shell's live badges current: on any counter-affecting socket event, refetch the
 * notification count and the business dashboard stats instead of waiting for the next poll.
 */
export function useLiveCounters(): void {
  const queryClient = useQueryClient();

  useEffect(() => {
    const socket = getRealtimeSocket();
    if (!socket.connected) socket.connect();
    const refresh = () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.notifications.unreadCount });
      void queryClient.invalidateQueries({ queryKey: queryKeys.business.dashboard });
      void queryClient.invalidateQueries({ queryKey: queryKeys.chat.conversations });
    };
    for (const event of COUNTER_EVENTS) socket.on(event, refresh);
    return () => {
      for (const event of COUNTER_EVENTS) socket.off(event, refresh);
    };
  }, [queryClient]);
}
