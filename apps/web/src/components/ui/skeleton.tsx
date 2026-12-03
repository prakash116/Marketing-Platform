import { cn } from "@/lib/utils";

import type { ComponentPropsWithoutRef } from "react";

/** A loading placeholder block. Reuses the existing `animate-pulse-soft` keyframe. */
export function Skeleton({ className, ...props }: ComponentPropsWithoutRef<"div">) {
  return (
    <div
      aria-hidden="true"
      className={cn("animate-pulse-soft rounded-md bg-muted", className)}
      {...props}
    />
  );
}
