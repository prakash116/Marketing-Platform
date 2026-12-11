import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/api/client";

import { queryKeys } from "./query-keys";
import { toQueryString } from "./query-string";

import type {
  ApiSuccess,
  ConversationListItem,
  CursorMeta,
  MessageView,
  PaginatedResponse,
  SendMessageInput,
  StartConversationInput,
} from "@aurevia/shared";

const MESSAGES_PAGE_SIZE = 50;

/**
 * Open (or reuse) the conversation with a creator or business. The API answers 403 when the
 * pair has no application, invite, offer, contract or accepted connection yet.
 */
export function useStartConversation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: StartConversationInput) =>
      api<ApiSuccess<ConversationListItem>>("/conversations", {
        method: "POST",
        auth: true,
        body,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.chat.conversations });
    },
  });
}

export function useConversations() {
  return useQuery({
    queryKey: queryKeys.chat.conversations,
    queryFn: () =>
      api<PaginatedResponse<ConversationListItem, CursorMeta>>("/conversations", { auth: true }),
    select: (response) => response.data,
    // Realtime (`message:new`) keeps this fresh while a tab is open; the poll is just a
    // fallback for a socket drop, so it can be slow.
    refetchInterval: 30_000,
  });
}

/**
 * Newest-first pages from the API, same as the backend returns them — `useMessagesForDisplay`
 * is what flips that into reading order. `getNextPageParam` walks further into the past.
 */
export function useMessages(conversationId: string | null) {
  return useInfiniteQuery({
    queryKey: queryKeys.chat.messages(conversationId ?? ""),
    queryFn: ({ pageParam }: { pageParam: string | undefined }) =>
      api<PaginatedResponse<MessageView, CursorMeta>>(
        `/conversations/${conversationId}/messages${toQueryString({ limit: MESSAGES_PAGE_SIZE, cursor: pageParam })}`,
        { auth: true },
      ),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => (lastPage.meta.hasMore ? lastPage.meta.nextCursor : undefined),
    enabled: conversationId !== null,
  });
}

/** Oldest-first, ready to render top-to-bottom. */
export function useMessagesForDisplay(conversationId: string | null) {
  const query = useMessages(conversationId);
  const messages = query.data ? query.data.pages.flatMap((page) => page.data).reverse() : [];
  return {
    messages,
    isLoading: query.isLoading,
    hasNextPage: query.hasNextPage,
    isFetchingNextPage: query.isFetchingNextPage,
    fetchNextPage: query.fetchNextPage,
  };
}

export function useSendMessage(conversationId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: SendMessageInput) =>
      api<ApiSuccess<MessageView>>(`/conversations/${conversationId}/messages`, {
        method: "POST",
        body,
        auth: true,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.chat.messages(conversationId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.chat.conversations });
    },
  });
}

export function useMarkConversationRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (conversationId: string) =>
      api<ApiSuccess<{ success: boolean }>>(`/conversations/${conversationId}/read`, {
        method: "POST",
        auth: true,
      }),
    onSuccess: (_, conversationId) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.chat.conversations });
      void queryClient.invalidateQueries({ queryKey: queryKeys.chat.messages(conversationId) });
    },
  });
}
