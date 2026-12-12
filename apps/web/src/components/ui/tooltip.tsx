import { useId, type ReactNode } from "react";

import { cn } from "@/lib/utils";

/**
 * Minimal hover/focus tooltip: shows while the wrapper is hovered or anything inside it has
 * keyboard focus. Locked controls should use aria-disabled (not `disabled`) so they stay
 * focusable; wire the text up with aria-describedby so screen readers announce it.
 */
export function Tooltip({
  content,
  children,
  side = "top",
  className,
}: {
  content: string;
  /** Receives the tooltip id for its own aria-describedby. */
  children: (describedBy: string) => ReactNode;
  side?: "top" | "bottom";
  className?: string;
}) {
  const id = useId();
  return (
    <span className={cn("group/tip relative inline-flex", className)}>
      {children(id)}
      <span
        role="tooltip"
        id={id}
        className={cn(
          "pointer-events-none invisible absolute left-1/2 z-50 w-max max-w-56 -translate-x-1/2 rounded-md bg-foreground px-2.5 py-1.5 text-center text-[12px] font-medium text-background opacity-0 shadow-lg transition-opacity duration-150",
          "group-hover/tip:visible group-hover/tip:opacity-100 group-has-[:focus-visible]/tip:visible group-has-[:focus-visible]/tip:opacity-100",
          side === "top" ? "bottom-full mb-2" : "top-full mt-2",
        )}
      >
        {content}
      </span>
    </span>
  );
}
