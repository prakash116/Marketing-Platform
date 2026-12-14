import { formatDistanceToNowStrict } from "date-fns";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { cn, initials } from "@/lib/utils";

import { chatCopy } from "./copy";

import type { ConversationListItem } from "@aurevia/shared";

export function ConversationList({
  conversations,
  isLoading,
  activeId,
  onSelect,
  emptyTitle = chatCopy.noConversations,
  emptyHint = chatCopy.noConversationsHint,
}: {
  conversations: ConversationListItem[];
  isLoading: boolean;
  activeId: string | null;
  onSelect: (id: string) => void;
  emptyTitle?: string;
  emptyHint?: string;
}) {
  if (isLoading) {
    return (
      <div className="flex flex-col gap-1 p-2">
        {Array.from({ length: 5 }, (_, i) => (
          <Skeleton key={i} className="h-16 w-full" />
        ))}
      </div>
    );
  }

  if (conversations.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-1 p-6 text-center">
        <p className="text-[14px] font-semibold text-foreground">{emptyTitle}</p>
        <p className="text-[12.5px] text-muted-foreground">{emptyHint}</p>
      </div>
    );
  }

  return (
    <ul className="flex flex-1 flex-col overflow-y-auto">
      {conversations.map((conversation) => {
        const active = conversation.id === activeId;
        return (
          <li key={conversation.id}>
            <button
              type="button"
              onClick={() => {
                onSelect(conversation.id);
              }}
              className={cn(
                "flex w-full items-center gap-3 border-b border-border px-3 py-3 text-left transition-colors duration-150 hover:bg-muted",
                active && "bg-primary-soft",
              )}
            >
              <Avatar>
                <AvatarImage src={conversation.counterpart.avatarUrl ?? undefined} alt="" />
                <AvatarFallback>{initials(conversation.counterpart.name)}</AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-[13.5px] font-semibold text-foreground">
                    {conversation.counterpart.name}
                  </p>
                  {conversation.lastMessageAt ? (
                    <span className="shrink-0 text-[11px] text-muted-foreground">
                      {formatDistanceToNowStrict(new Date(conversation.lastMessageAt))}
                    </span>
                  ) : null}
                </div>
                {conversation.jobTitle ? (
                  <p className="truncate text-[11.5px] text-muted-foreground">
                    {conversation.jobTitle}
                  </p>
                ) : null}
                <p className="truncate text-[12.5px] text-muted-foreground">
                  {conversation.lastMessagePreview}
                </p>
              </div>
              {conversation.unreadCount > 0 ? (
                <Badge variant="primary" className="shrink-0">
                  {conversation.unreadCount}
                </Badge>
              ) : null}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
