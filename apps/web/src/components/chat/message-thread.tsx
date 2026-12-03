"use client";

import { useVirtualizer } from "@tanstack/react-virtual";
import { Loader2 } from "lucide-react";
import { useEffect, useRef } from "react";

import { Skeleton } from "@/components/ui/skeleton";

import { chatCopy } from "./copy";
import { MessageBubble } from "./message-bubble";

import type { MessageView } from "@aurevia/shared";

export function MessageThread({
  messages,
  isLoading,
  currentUserId,
  hasEarlier,
  isFetchingEarlier,
  onLoadEarlier,
  typingLabel,
}: {
  messages: MessageView[];
  isLoading: boolean;
  currentUserId: string | null;
  hasEarlier: boolean;
  isFetchingEarlier: boolean;
  onLoadEarlier: () => void;
  typingLabel: string | null;
}) {
  // react-virtual's useVirtualizer() returns functions (scrollToIndex, measureElement, …) that
  // the React Compiler cannot safely memoize — opt this component out rather than fight it.
  "use no memo";

  const scrollRef = useRef<HTMLDivElement>(null);
  const lastMessageId = messages.at(-1)?.id;

  // eslint-disable-next-line react-hooks/incompatible-library -- TanStack Virtual is the approved virtualiser; the component re-renders on scroll anyway.
  const virtualizer = useVirtualizer({
    count: messages.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => 64,
    overscan: 8,
  });

  // New message (or first load): jump to the bottom, like every chat app does.
  useEffect(() => {
    if (messages.length > 0) virtualizer.scrollToIndex(messages.length - 1, { align: "end" });
    // Only re-run when the newest message changes, not on every virtualizer re-measure.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lastMessageId, messages.length]);

  if (isLoading) {
    return (
      <div className="flex flex-1 flex-col gap-3 p-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className={i % 2 ? "ml-auto h-10 w-2/5" : "h-10 w-1/2"} />
        ))}
      </div>
    );
  }

  if (messages.length === 0) {
    return (
      <div className="flex flex-1 items-center justify-center p-6 text-[13px] text-muted-foreground">
        {chatCopy.noMessagesYet}
      </div>
    );
  }

  return (
    <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-3">
      {hasEarlier ? (
        <div className="mb-3 flex justify-center">
          <button
            type="button"
            onClick={onLoadEarlier}
            disabled={isFetchingEarlier}
            className="flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-[12px] font-semibold text-text-secondary hover:bg-border disabled:opacity-60"
          >
            {isFetchingEarlier ? (
              <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
            ) : null}
            {chatCopy.loadEarlier}
          </button>
        </div>
      ) : null}

      <div style={{ height: virtualizer.getTotalSize(), position: "relative" }}>
        {virtualizer.getVirtualItems().map((row) => {
          const message = messages[row.index];
          if (!message) return null;
          return (
            <div
              key={message.id}
              data-index={row.index}
              ref={virtualizer.measureElement}
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                width: "100%",
                transform: `translateY(${row.start}px)`,
                paddingBottom: 10,
              }}
            >
              <MessageBubble message={message} isMine={message.senderId === currentUserId} />
            </div>
          );
        })}
      </div>

      {typingLabel ? (
        <p className="mt-2 animate-fade-up text-[12px] text-muted-foreground">{typingLabel}</p>
      ) : null}
    </div>
  );
}
