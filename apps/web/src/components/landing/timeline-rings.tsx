"use client";

import { m } from "motion/react";

import { DURATION, EASE_EXPO } from "@/lib/motion";

/**
 * A ring per step that draws itself (stroke) the first time the timeline scrolls into view,
 * one after another. The check inside fades in once its ring is drawn.
 */
export function TimelineRing({ index }: { index: number }) {
  const delay = index * 0.18;
  return (
    <m.svg
      viewBox="0 0 40 40"
      className="size-10 shrink-0"
      aria-hidden="true"
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount: 0.6 }}
    >
      <circle cx="20" cy="20" r="17" className="fill-white/5 stroke-white/15" strokeWidth="2" />
      <m.circle
        cx="20"
        cy="20"
        r="17"
        fill="none"
        className="stroke-accent-400"
        strokeWidth="2.5"
        strokeLinecap="round"
        transform="rotate(-90 20 20)"
        variants={{
          hidden: { pathLength: 0 },
          show: { pathLength: 1, transition: { duration: 0.6, ease: EASE_EXPO, delay } },
        }}
      />
      <m.path
        d="M13 20.5l4.5 4.5L27 15.5"
        fill="none"
        className="stroke-white"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        variants={{
          hidden: { opacity: 0, scale: 0.6 },
          show: {
            opacity: 1,
            scale: 1,
            transition: { duration: DURATION.base, ease: EASE_EXPO, delay: delay + 0.4 },
          },
        }}
        style={{ transformOrigin: "20px 20px" }}
      />
    </m.svg>
  );
}
