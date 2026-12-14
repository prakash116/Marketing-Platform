"use client";

import { MessageSquare } from "lucide-react";

import { Button, type ButtonProps } from "@/components/ui/button";
import { Tooltip } from "@/components/ui/tooltip";
import { type ChatTarget, useOpenChat } from "@/lib/api/chat";

import { messageButtonCopy as copy } from "./copy";

import type { StartConversationInput } from "@aurevia/shared";

/**
 * Opens (or creates) the chat with a creator (from the business side) or a business (from the
 * creator side). When no relation allows messaging yet it renders disabled, with a tooltip
 * explaining what unlocks it.
 */
export function MessageButton({
  target,
  context,
  canMessage = true,
  lockedHint = copy.locked,
  label = copy.label,
  ariaLabel,
  iconOnly = false,
  variant = "secondary",
  size = "md",
  className,
}: {
  target: ChatTarget;
  context?: StartConversationInput["context"];
  /** False renders an aria-disabled button with the "Send an invite or offer first" tooltip. */
  canMessage?: boolean;
  /** Tooltip (and toast) explaining what unlocks messaging; defaults to the business-side hint. */
  lockedHint?: string;
  label?: string;
  /** Names the person for screen readers, e.g. "Message Vikram Singh". */
  ariaLabel?: string;
  iconOnly?: boolean;
  variant?: ButtonProps["variant"];
  size?: ButtonProps["size"];
  className?: string;
}) {
  const chat = useOpenChat();
  const iconSize = iconOnly ? (size === "sm" ? "icon-sm" : "icon") : size;

  if (!canMessage) {
    return (
      <Tooltip content={lockedHint} className={className}>
        {(describedBy) => (
          <Button
            type="button"
            variant={variant}
            size={iconSize}
            // aria-disabled (not disabled) keeps it focusable so keyboard users reach the tooltip.
            aria-disabled="true"
            aria-label={ariaLabel ?? (iconOnly ? label : undefined)}
            aria-describedby={describedBy}
            className="cursor-not-allowed opacity-50 active:scale-100"
            onClick={(event) => event.preventDefault()}
          >
            <MessageSquare aria-hidden="true" />
            {iconOnly ? null : label}
          </Button>
        )}
      </Tooltip>
    );
  }

  return (
    <Button
      type="button"
      variant={variant}
      size={iconSize}
      loading={chat.isPending}
      aria-label={ariaLabel ?? (iconOnly ? label : undefined)}
      title={iconOnly ? label : undefined}
      className={className}
      onClick={() => chat.open(target, { context, notAllowed: lockedHint, failed: copy.failed })}
    >
      <MessageSquare aria-hidden="true" />
      {iconOnly ? null : label}
    </Button>
  );
}
