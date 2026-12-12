import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { api, ApiError } from "@/lib/api/client";

import { queryKeys } from "./query-keys";
import { toQueryString } from "./query-string";

import type {
  ApiSuccess,
  ChatPermissionView,
  ConversationFilter,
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

/** Where each side's inbox lives. */
export const MESSAGES_PATH = {
  business: "/business/messages",
  creator: "/creator/messages",
} as const;

export type ChatTarget = { creatorId: string } | { businessId: string };

/**
 * Open (or create) the chat with a creator (business side) or a business (creator side) and go
 * to it. A 403 means there is no relation yet; `notAllowed` is shown as the toast then.
 */
export function useOpenChat() {
  const router = useRouter();
  const start = useStartConversation();
  const open = (
    target: ChatTarget,
    opts: {
      context?: StartConversationInput["context"];
      notAllowed: string;
      failed: string;
    },
  ) =>
    start.mutate(
      { ...target, context: opts.context },
      {
        onSuccess: (res) => {
          const base = "creatorId" in target ? MESSAGES_PATH.business : MESSAGES_PATH.creator;
          router.push(`${base}?c=${res.data.id}`);
        },
        onError: (error) =>
          toast.error(
            error instanceof ApiError && error.status === 403 ? opts.notAllowed : opts.failed,
          ),
      },
    );
  return { open, isPending: start.isPending };
}

/** Business side: may I message this creator yet? */
export function useChatPermission(creatorId: string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.chat.permission(creatorId),
    queryFn: () =>
      api<ApiSuccess<ChatPermissionView>>(
        `/conversations/permission${toQueryString({ creatorId })}`,
        { auth: true },
      ),
    select: (response) => response.data,
    enabled: enabled && Boolean(creatorId),
  });
}

export function useConversations(filter: ConversationFilter = "all") {
  return useQuery({
    queryKey: queryKeys.chat.conversationList(filter),
    queryFn: () =>
      api<PaginatedResponse<ConversationListItem, CursorMeta>>(
        `/conversations${toQueryString({ filter: filter === "all" ? undefined : filter, limit: 50 })}`,
        { auth: true },
      ),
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
      // The business Messages badge counts unread messages (dashboard stats).
      void queryClient.invalidateQueries({ queryKey: queryKeys.business.dashboard });
    },
  });
}
