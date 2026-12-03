"use client";

import { Send } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";

import { chatCopy } from "./copy";

export function ComposeBox({
  onSend,
  onChange,
  disabled,
}: {
  onSend: (body: string) => void;
  onChange: () => void;
  disabled: boolean;
}) {
  const [value, setValue] = useState("");

  const send = () => {
    const body = value.trim();
    if (!body) return;
    onSend(body);
    setValue("");
  };

  return (
    <div className="flex items-end gap-2 border-t border-border p-3">
      <textarea
        value={value}
        onChange={(event) => {
          setValue(event.target.value);
          onChange();
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();
            send();
          }
        }}
        placeholder={chatCopy.composePlaceholder}
        rows={1}
        className="max-h-32 min-h-11 flex-1 resize-none rounded-lg border border-input bg-card px-3.5 py-2.5 text-[14px] text-foreground outline-none placeholder:text-muted-foreground focus:border-primary focus:ring-3 focus:ring-primary/15"
      />
      <Button
        size="icon"
        aria-label={chatCopy.send}
        disabled={disabled || value.trim().length === 0}
        onClick={send}
      >
        <Send aria-hidden="true" />
      </Button>
    </div>
  );
}
