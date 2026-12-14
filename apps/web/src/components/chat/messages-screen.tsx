"use client";

import {
  CONVERSATION_FILTERS,
  type ConversationFilter,
  type ChatParticipant,
} from "@aurevia/shared";
import { ArrowLeft, ExternalLink } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { toast } from "sonner";

import { ComposeBox } from "@/components/chat/compose-box";
import { ConversationList } from "@/components/chat/conversation-list";
import { chatCopy } from "@/components/chat/copy";
import { MessageThread } from "@/components/chat/message-thread";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { useSession } from "@/hooks/use-session";
import {
  MESSAGES_PATH,
  useConversations,
  useMarkConversationRead,
  useMessagesForDisplay,
  useSendMessage,
} from "@/lib/api/chat";
import { useConversationSocket } from "@/lib/realtime/use-conversation-socket";
import { cn, initials } from "@/lib/utils";

import type { Route } from "next";

/** Public page of the other side: `/c/[username]` for creators, `/b/[slug]` for businesses. */
function profileHref(p: ChatParticipant): Route | null {
  if (!p.handle) return null;
  return p.kind === "creator" ? `/c/${p.handle}` : `/b/${p.handle}`;
}

/**
 * Inbox + thread, shared by the creator and business shells. The open conversation (`?c=`) and
 * the list filter (`?filter=unread`) live in the URL, so notification links land on the thread.
 */
export function MessagesScreen({ side }: { side: "business" | "creator" }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const basePath = MESSAGES_PATH[side];
  const activeId = searchParams.get("c");
  const rawFilter = searchParams.get("filter");
  const filter: ConversationFilter = (CONVERSATION_FILTERS as readonly string[]).includes(
    rawFilter ?? "",
  )
    ? (rawFilter as ConversationFilter)
    : "all";
  const { user } = useSession();

  const listQuery = useConversations(filter);
  // The open thread may be filtered out of "Unread" once read; look it up in the full list.
  const allQuery = useConversations("all");
  const {
    messages,
    isLoading: messagesLoading,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
  } = useMessagesForDisplay(activeId);
  const sendMessage = useSendMessage(activeId ?? "");
  const markRead = useMarkConversationRead();
  const { typingUserId, notifyTyping, stopTyping } = useConversationSocket(activeId);

  const activeConversation =
    allQuery.data?.find((c) => c.id === activeId) ??
    listQuery.data?.find((c) => c.id === activeId) ??
    null;
  const unreadCount = activeConversation?.unreadCount ?? 0;

  useEffect(() => {
    if (activeId && unreadCount > 0) markRead.mutate(activeId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeId, unreadCount]);

  const href = (next: { c?: string | null; filter?: ConversationFilter }) => {
    const params = new URLSearchParams();
    const f = next.filter ?? filter;
    if (f !== "all") params.set("filter", f);
    const c = next.c === undefined ? activeId : next.c;
    if (c) params.set("c", c);
    const qs = params.toString();
    return (qs ? `${basePath}?${qs}` : basePath) as Route;
  };

  const counterpart = activeConversation?.counterpart;
  const counterpartHref = counterpart ? profileHref(counterpart) : null;
  const unreadOnly = filter === "unread";

  return (
    <div className="-m-4 flex h-[calc(100dvh-7.5rem)] overflow-hidden rounded-xl border border-border bg-card lg:-m-8 lg:h-[calc(100dvh-5rem)]">
      <div
        className={cn(
          "flex w-full flex-col border-r border-border sm:w-80",
          activeId && "hidden sm:flex",
        )}
      >
        <div className="flex flex-col gap-3 border-b border-border p-4">
          <h1 className="text-[16px] font-semibold text-foreground">{chatCopy.title}</h1>
          <div role="group" aria-label={chatCopy.filtersLabel} className="flex gap-2">
            {CONVERSATION_FILTERS.map((f) => (
              <button
                key={f}
                type="button"
                aria-pressed={f === filter}
                onClick={() => router.replace(href({ filter: f }))}
                className={cn(
                  "h-8 rounded-full border px-3 text-[13px] font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  f === filter
                    ? "border-primary bg-primary-soft text-primary-soft-foreground"
                    : "border-border bg-card text-text-secondary hover:text-foreground",
                )}
              >
                {chatCopy.filters[f]}
              </button>
            ))}
          </div>
        </div>
        <ConversationList
          conversations={listQuery.data ?? []}
          isLoading={listQuery.isLoading}
          activeId={activeId}
          onSelect={(id) => router.push(href({ c: id }))}
          emptyTitle={unreadOnly ? chatCopy.noUnread : chatCopy.noConversations}
          emptyHint={
            unreadOnly
              ? chatCopy.noUnreadHint
              : side === "business"
                ? chatCopy.noConversationsHintBusiness
                : chatCopy.noConversationsHint
          }
        />
      </div>

      <div className={cn("flex min-w-0 flex-1 flex-col", !activeId && "hidden sm:flex")}>
        {!activeId || !activeConversation || !counterpart ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-1 p-6 text-center">
            <p className="text-[14px] font-semibold text-foreground">
              {chatCopy.selectConversation}
            </p>
            <p className="text-[12.5px] text-muted-foreground">{chatCopy.selectConversationHint}</p>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-3 border-b border-border p-3">
              <button
                type="button"
                aria-label={chatCopy.backToList}
                onClick={() => router.push(href({ c: null }))}
                className="flex size-8 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-muted sm:hidden"
              >
                <ArrowLeft className="size-4.5" aria-hidden="true" />
              </button>
              <Avatar className="size-9">
                <AvatarImage src={counterpart.avatarUrl ?? undefined} alt="" />
                <AvatarFallback>{initials(counterpart.name)}</AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="truncate text-[14px] font-semibold text-foreground">
                    {counterpart.name}
                  </p>
                  <Badge variant="neutral" className="shrink-0">
                    {chatCopy.kind[counterpart.kind]}
                  </Badge>
                </div>
                {activeConversation.jobTitle ? (
                  <p className="truncate text-[12px] text-muted-foreground">
                    {chatCopy.aboutJob(activeConversation.jobTitle)}
                  </p>
                ) : null}
              </div>
              {counterpartHref ? (
                <Link
                  href={counterpartHref}
                  aria-label={chatCopy.viewProfileOf(counterpart.name)}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2 py-1.5 text-[13px] font-medium text-primary outline-none hover:bg-primary-soft focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <ExternalLink className="size-4" aria-hidden="true" />
                  <span className="hidden md:inline">{chatCopy.viewProfile}</span>
                </Link>
              ) : null}
            </div>
            <MessageThread
              messages={messages}
              isLoading={messagesLoading}
              currentUserId={user?.id ?? null}
              hasEarlier={hasNextPage}
              isFetchingEarlier={isFetchingNextPage}
              onLoadEarlier={() => {
                void fetchNextPage();
              }}
              typingLabel={typingUserId ? `${counterpart.name} ${chatCopy.typingSuffix}` : null}
            />
            <ComposeBox
              disabled={sendMessage.isPending}
              onChange={notifyTyping}
              onSend={(body) => {
                stopTyping();
                sendMessage.mutate(
                  { body, mediaIds: [] },
                  { onError: () => toast.error(chatCopy.sendError) },
                );
              }}
            />
          </>
        )}
      </div>
    </div>
  );
}
