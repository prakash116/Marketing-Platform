import { format } from "date-fns";

import { cn } from "@/lib/utils";

import type { MessageView } from "@aurevia/shared";

export function MessageBubble({ message, isMine }: { message: MessageView; isMine: boolean }) {
  return (
    <div className={cn("flex", isMine ? "justify-end" : "justify-start")}>
      <div
        className={cn(
          "max-w-[80%] rounded-2xl px-3.5 py-2 text-[14px] leading-5",
          isMine
            ? "rounded-br-sm bg-primary text-primary-foreground"
            : "rounded-bl-sm bg-muted text-foreground",
        )}
      >
        <p className="break-words whitespace-pre-wrap">{message.body}</p>
        <p
          className={cn(
            "mt-1 text-[10.5px]",
            isMine ? "text-primary-foreground/70" : "text-muted-foreground",
          )}
        >
          {format(new Date(message.createdAt), "p")}
        </p>
      </div>
    </div>
  );
}
