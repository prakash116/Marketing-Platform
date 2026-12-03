"use client";

import { ArrowLeft } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { toast } from "sonner";

import { ComposeBox } from "@/components/chat/compose-box";
import { ConversationList } from "@/components/chat/conversation-list";
import { chatCopy } from "@/components/chat/copy";
import { MessageThread } from "@/components/chat/message-thread";
import { useSession } from "@/hooks/use-session";
import {
  useConversations,
  useMarkConversationRead,
  useMessagesForDisplay,
  useSendMessage,
} from "@/lib/api/chat";
import { useConversationSocket } from "@/lib/realtime/use-conversation-socket";
import { cn } from "@/lib/utils";

export default function MessagesPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const activeId = searchParams.get("c");
  const { user } = useSession();

  const { data: conversations, isLoading: conversationsLoading } = useConversations();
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

  const activeConversation = conversations?.find((c) => c.id === activeId) ?? null;
  const unreadCount = activeConversation?.unreadCount ?? 0;

  useEffect(() => {
    if (activeId && unreadCount > 0) markRead.mutate(activeId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeId, unreadCount]);

  const selectConversation = (id: string) => {
    router.push(`/creator/messages?c=${id}`);
  };

  return (
    <div className="-m-4 flex h-[calc(100dvh-7.5rem)] overflow-hidden rounded-xl border border-border bg-card lg:-m-8 lg:h-[calc(100dvh-5rem)]">
      <div
        className={cn(
          "flex w-full flex-col border-r border-border sm:w-80",
          activeId && "hidden sm:flex",
        )}
      >
        <div className="border-b border-border p-4">
          <h1 className="text-[16px] font-semibold text-foreground">{chatCopy.title}</h1>
        </div>
        <ConversationList
          conversations={conversations ?? []}
          isLoading={conversationsLoading}
          activeId={activeId}
          onSelect={selectConversation}
        />
      </div>

      <div className={cn("flex flex-1 flex-col", !activeId && "hidden sm:flex")}>
        {!activeId || !activeConversation ? (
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
                onClick={() => router.push("/creator/messages")}
                className="flex size-8 items-center justify-center rounded-full text-muted-foreground hover:bg-muted sm:hidden"
              >
                <ArrowLeft className="size-4.5" aria-hidden="true" />
              </button>
              <div className="min-w-0">
                <p className="truncate text-[14px] font-semibold text-foreground">
                  {activeConversation.counterpart.name}
                </p>
                {activeConversation.jobTitle ? (
                  <p className="truncate text-[12px] text-muted-foreground">
                    {activeConversation.jobTitle}
                  </p>
                ) : null}
              </div>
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
              typingLabel={
                typingUserId
                  ? `${activeConversation.counterpart.name} ${chatCopy.typingSuffix}`
                  : null
              }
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
