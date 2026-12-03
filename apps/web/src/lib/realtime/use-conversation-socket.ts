"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";

import { queryKeys } from "@/lib/api/query-keys";

import { getRealtimeSocket } from "./socket";

import type { MessageView, PaginatedResponse } from "@aurevia/shared";
import type { InfiniteData } from "@tanstack/react-query";

interface TypingEvent {
  conversationId: string;
  userId: string;
  typing: boolean;
}
interface ReadEvent {
  conversationId: string;
}

const TYPING_IDLE_MS = 2000;

/**
 * Joins/leaves the conversation's Socket.IO room and keeps the TanStack Query
 * cache in sync with `message:new` / `message:read` / `typing` instead of
 * only polling — see `chat.gateway.ts` / `realtime.gateway.ts` for the exact
 * event contract this follows.
 */
export function useConversationSocket(conversationId: string | null) {
  const queryClient = useQueryClient();
  const [typingUserId, setTypingUserId] = useState<string | null>(null);
  const isTypingRef = useRef(false);
  const idleTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    if (!conversationId) return;
    const socket = getRealtimeSocket();
    if (!socket.connected) socket.connect();
    socket.emit("conversation:join", { conversationId });

    const onMessageNew = (message: MessageView) => {
      if (message.conversationId !== conversationId) return;
      queryClient.setQueryData<InfiniteData<PaginatedResponse<MessageView>>>(
        queryKeys.chat.messages(conversationId),
        (data) => {
          if (!data) return data;
          const [first, ...rest] = data.pages;
          if (!first || first.data.some((m) => m.id === message.id)) return data;
          return { ...data, pages: [{ ...first, data: [message, ...first.data] }, ...rest] };
        },
      );
      void queryClient.invalidateQueries({ queryKey: queryKeys.chat.conversations });
    };

    const onMessageRead = (_event: ReadEvent) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.chat.conversations });
    };

    const onTyping = (event: TypingEvent) => {
      if (event.conversationId !== conversationId) return;
      setTypingUserId(event.typing ? event.userId : null);
    };

    socket.on("message:new", onMessageNew);
    socket.on("message:read", onMessageRead);
    socket.on("typing", onTyping);

    return () => {
      socket.emit("conversation:leave", { conversationId });
      socket.off("message:new", onMessageNew);
      socket.off("message:read", onMessageRead);
      socket.off("typing", onTyping);
      setTypingUserId(null);
    };
  }, [conversationId, queryClient]);

  /** Call on every compose-input change. Debounced: one `typing:start`, then one
   *  `typing:stop` after ~2s of silence — never a flood of events per keystroke. */
  const notifyTyping = useCallback(() => {
    if (!conversationId) return;
    const socket = getRealtimeSocket();
    if (!isTypingRef.current) {
      isTypingRef.current = true;
      socket.emit("typing:start", { conversationId });
    }
    clearTimeout(idleTimerRef.current);
    idleTimerRef.current = setTimeout(() => {
      isTypingRef.current = false;
      socket.emit("typing:stop", { conversationId });
    }, TYPING_IDLE_MS);
  }, [conversationId]);

  const stopTyping = useCallback(() => {
    if (!conversationId || !isTypingRef.current) return;
    clearTimeout(idleTimerRef.current);
    isTypingRef.current = false;
    getRealtimeSocket().emit("typing:stop", { conversationId });
  }, [conversationId]);

  return { typingUserId, notifyTyping, stopTyping };
}
