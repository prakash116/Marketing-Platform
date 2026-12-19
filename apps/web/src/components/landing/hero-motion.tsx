import { cn } from "@/lib/utils";

import type { ComponentPropsWithoutRef, CSSProperties, ReactNode } from "react";

/**
 * The hero's entry sequence: title → subtitle (+120 ms) → search (+200 ms) → chips (60 ms
 * stagger) → cards (80 ms stagger). Pure CSS keyframes (`scale-in-up`, `fade-up`) so the
 * hero is visible as soon as the stylesheet loads, costs no hydration, and simply shows
 * under the OS reduce-motion setting (`motion-safe:`). Server components.
 */
const FADE_UP = "motion-safe:animate-[fade-up_400ms_var(--ease-expo)_both]";
const SCALE_IN_UP = "motion-safe:animate-scale-in-up";

function delayStyle(seconds: number): CSSProperties | undefined {
  return seconds ? { animationDelay: `${seconds}s` } : undefined;
}

export function HeroEnter({
  step,
  className,
  children,
}: {
  step: "title" | "subtitle" | "search";
  className?: string;
  children: ReactNode;
}) {
  const delay = { title: 0, subtitle: 0.12, search: 0.2 }[step];
  return (
    <div
      className={cn(step === "title" ? SCALE_IN_UP : FADE_UP, className)}
      style={delayStyle(delay)}
    >
      {children}
    </div>
  );
}

/** Parent for a staggered row; give each `<HeroItem>` its `delay` (`delay + index × step`). */
export function HeroStagger({
  className,
  children,
  as = "div",
  ...props
}: {
  className?: string;
  children: ReactNode;
  as?: "div" | "ul";
} & Pick<ComponentPropsWithoutRef<"div">, "aria-label">) {
  const Tag = as;
  return (
    <Tag className={className} {...props}>
      {children}
    </Tag>
  );
}

export function HeroItem({
  delay = 0,
  className,
  children,
  as = "div",
}: {
  /** Seconds before this item fades up. */
  delay?: number;
  className?: string;
  children: ReactNode;
  as?: "div" | "li";
}) {
  const Tag = as;
  return (
    <Tag className={cn(FADE_UP, className)} style={delayStyle(delay)}>
      {children}
    </Tag>
  );
}

/** `delay + index × step`, rounded so the inline style stays short. */
export function staggerDelay(index: number, step: number, delay = 0): number {
  return Math.round((delay + index * step) * 1000) / 1000;
}
