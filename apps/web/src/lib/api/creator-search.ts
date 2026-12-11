import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/api/client";

import { queryKeys } from "./query-keys";
import { toQueryString } from "./query-string";

import type {
  AddShortlistItemInput,
  ApiSuccess,
  ConnectionView,
  CreateShortlistInput,
  CreatorSearchCard,
  CreatorSearchMeta,
  PaginatedResponse,
  RequestConnectionInput,
  ShortlistSummary,
} from "@aurevia/shared";

/** Business-side discovery: creator search, shortlists and connection requests. */

export const CREATOR_SEARCH_PAGE_SIZE = 24;

/** `GET /creators/search`, cursor-paged; `query` comes from `toCreatorSearchQuery`. */
export function useCreatorSearch(query: Record<string, string | number | boolean | undefined>) {
  return useInfiniteQuery({
    queryKey: queryKeys.business.creatorSearch(query),
    queryFn: ({ pageParam }) =>
      api<PaginatedResponse<CreatorSearchCard, CreatorSearchMeta>>(
        `/creators/search${toQueryString({ ...query, cursor: pageParam, limit: CREATOR_SEARCH_PAGE_SIZE })}`,
        { auth: true },
      ),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) =>
      last.meta.hasMore ? (last.meta.nextCursor ?? undefined) : undefined,
    // Keep the old results on screen while a changed filter loads.
    placeholderData: (previous) => previous,
  });
}

/** My shortlists; with `creatorId`, each says whether that creator is on it. */
export function useShortlists(creatorId?: string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.business.shortlists(creatorId),
    queryFn: () =>
      api<ApiSuccess<ShortlistSummary[]>>(
        `/businesses/me/shortlists${toQueryString({ creatorId })}`,
        { auth: true },
      ),
    select: (response) => response.data,
    enabled,
  });
}

function useInvalidateShortlists() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: queryKeys.business.shortlistsAll });
}

export function useCreateShortlist() {
  const invalidate = useInvalidateShortlists();
  return useMutation({
    mutationFn: (body: CreateShortlistInput) =>
      api<ApiSuccess<ShortlistSummary>>("/businesses/me/shortlists", {
        method: "POST",
        auth: true,
        body,
      }),
    onSuccess: () => void invalidate(),
  });
}

export function useAddToShortlist() {
  const invalidate = useInvalidateShortlists();
  return useMutation({
    mutationFn: ({ shortlistId, ...body }: AddShortlistItemInput & { shortlistId: string }) =>
      api(`/businesses/me/shortlists/${shortlistId}/items`, { method: "POST", auth: true, body }),
    onSuccess: () => void invalidate(),
  });
}

export function useRemoveFromShortlist() {
  const invalidate = useInvalidateShortlists();
  return useMutation({
    mutationFn: ({ shortlistId, creatorId }: { shortlistId: string; creatorId: string }) =>
      api(`/businesses/me/shortlists/${shortlistId}/items/${creatorId}`, {
        method: "DELETE",
        auth: true,
      }),
    onSuccess: () => void invalidate(),
  });
}

/** `POST /connections` — a request to a creator or business (accepts theirs if they asked). */
export function useRequestConnection() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: RequestConnectionInput) =>
      api<ApiSuccess<ConnectionView>>("/connections", { method: "POST", auth: true, body }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.connections.all });
    },
  });
}
