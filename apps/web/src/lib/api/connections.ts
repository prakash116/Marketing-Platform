import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/api/client";

import { queryKeys } from "./query-keys";
import { toQueryString } from "./query-string";

import type {
  ApiSuccess,
  ConnectionCounts,
  ConnectionView,
  CursorMeta,
  PaginatedResponse,
} from "@aurevia/shared";

/** Connections screen tabs: accepted connections, requests I received, requests I sent. */
export const CONNECTION_TABS = ["connected", "requests", "sent"] as const;
export type ConnectionTab = (typeof CONNECTION_TABS)[number];
export const CONNECTION_KINDS = ["all", "creator", "business"] as const;
export type ConnectionKindFilter = (typeof CONNECTION_KINDS)[number];

const tabQuery: Record<ConnectionTab, { status: string; direction?: string }> = {
  connected: { status: "ACCEPTED" },
  requests: { status: "PENDING", direction: "incoming" },
  sent: { status: "PENDING", direction: "outgoing" },
};

export function useConnections(tab: ConnectionTab, kind: ConnectionKindFilter) {
  return useInfiniteQuery({
    queryKey: queryKeys.connections.list(tab, kind),
    queryFn: ({ pageParam }) =>
      api<PaginatedResponse<ConnectionView, CursorMeta>>(
        `/connections${toQueryString({
          ...tabQuery[tab],
          kind: kind === "all" ? undefined : kind,
          cursor: pageParam,
          limit: 20,
        })}`,
        { auth: true },
      ),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) =>
      last.meta.hasMore ? (last.meta.nextCursor ?? undefined) : undefined,
  });
}

export function useConnectionCounts() {
  return useQuery({
    queryKey: queryKeys.connections.counts,
    queryFn: () => api<ApiSuccess<ConnectionCounts>>("/connections/counts", { auth: true }),
    select: (response) => response.data,
  });
}

export type ConnectionAction = "accept" | "decline" | "remove";

export function useConnectionAction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, action }: { id: string; action: ConnectionAction }) =>
      action === "remove"
        ? api(`/connections/${id}`, { method: "DELETE", auth: true })
        : api(`/connections/${id}/${action}`, { method: "POST", auth: true }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.connections.all });
      // Public pages show the connection state from the viewer query.
      void queryClient.invalidateQueries({ queryKey: ["public", "viewer"] });
    },
  });
}
