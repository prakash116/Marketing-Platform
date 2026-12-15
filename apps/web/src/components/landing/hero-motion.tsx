"use client";

import { m, type Variants } from "motion/react";

import { fadeUp, scaleInUp, stagger } from "@/lib/motion";

import type { ReactNode } from "react";

/**
 * The hero's entry sequence: title → subtitle (+120 ms) → search (+200 ms) → chips (60 ms
 * stagger) → cards (80 ms stagger). Each wrapper plays once on mount; the OS reduce-motion
 * setting turns everything into a plain fade through `MotionConfig`.
 */
export function HeroEnter({
  step,
  className,
  children,
}: {
  step: "title" | "subtitle" | "search";
  className?: string;
  children: ReactNode;
}) {
  const variants: Variants = step === "title" ? scaleInUp : fadeUp;
  const delay = { title: 0, subtitle: 0.12, search: 0.2 }[step];
  return (
    <m.div
      initial="hidden"
      animate="show"
      variants={variants}
      transition={{ delay }}
      className={className}
    >
      {children}
    </m.div>
  );
}

/** Parent for a staggered row; wrap each child in `<HeroItem>`. */
export function HeroStagger({
  step,
  delay = 0,
  className,
  children,
  as = "div",
}: {
  step: number;
  delay?: number;
  className?: string;
  children: ReactNode;
  as?: "div" | "ul";
}) {
  const Tag = as === "ul" ? m.ul : m.div;
  return (
    <Tag initial="hidden" animate="show" variants={stagger(step, delay)} className={className}>
      {children}
    </Tag>
  );
}

export function HeroItem({
  className,
  children,
  as = "div",
}: {
  className?: string;
  children: ReactNode;
  as?: "div" | "li";
}) {
  const Tag = as === "li" ? m.li : m.div;
  return (
    <Tag variants={fadeUp} className={className}>
      {children}
    </Tag>
  );
}
