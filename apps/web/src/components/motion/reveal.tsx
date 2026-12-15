"use client";

import { type HTMLMotionProps, m, type Variants } from "motion/react";

import { fadeUp } from "@/lib/motion";

import type { ReactNode } from "react";

export interface RevealProps extends Omit<HTMLMotionProps<"div">, "children" | "variants"> {
  /** Variants with `hidden` and `show` keys; defaults to `fadeUp`. */
  variants?: Variants;
  /** Seconds to wait once in view. */
  delay?: number;
  /** How much of the element must be visible before it plays (0–1). */
  amount?: number;
  children?: ReactNode;
}

/**
 * Plays `variants.show` the first time the element scrolls into view, then stays. Wrap a
 * section or a card; for lists, put `stagger()` on the wrapper and `fadeUp` on the items.
 * Honors the OS reduce-motion setting through `MotionConfig` (opacity only).
 */
export function Reveal({
  variants = fadeUp,
  delay = 0,
  amount = 0.2,
  children,
  ...props
}: RevealProps) {
  return (
    <m.div
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount }}
      variants={variants}
      transition={delay ? { delay } : undefined}
      {...props}
    >
      {children}
    </m.div>
  );
}
