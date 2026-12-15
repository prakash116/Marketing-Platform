import type { Transition, Variants } from "motion/react";

/** `--ease-expo` from globals.css, for `motion` transitions. */
export const EASE_EXPO = [0.16, 1, 0.3, 1] as const;

/** Durations in seconds, matching `--duration-150/250/400`. */
export const DURATION = { fast: 0.15, base: 0.25, slow: 0.4 } as const;

const enter: Transition = { duration: DURATION.slow, ease: EASE_EXPO };

/** Opacity 0→1 while rising 16 px. Use with `initial="hidden" animate="show"` or `<Reveal>`. */
export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: enter },
};

/** `fadeUp` plus a slight scale from 0.96: hero titles and panels. */
export const scaleInUp: Variants = {
  hidden: { opacity: 0, y: 16, scale: 0.96 },
  show: { opacity: 1, y: 0, scale: 1, transition: enter },
};

/** The pastel workflow panel: fade, 12 px rise and scale from 0.98. */
export const panelIn: Variants = {
  hidden: { opacity: 0, y: 12, scale: 0.98 },
  show: { opacity: 1, y: 0, scale: 1, transition: enter },
};

/**
 * Parent variants that play children one after another. Children use `fadeUp` or
 * `scaleInUp`; `delay` shifts the whole group (seconds).
 */
export function stagger(step = 0.07, delay = 0): Variants {
  return {
    hidden: {},
    show: {
      // TODO(motion): migrate to `delayChildren: stagger(step)` (deprecated API kept to
      // match stagger-list.tsx until both move together).
      // eslint-disable-next-line @typescript-eslint/no-deprecated
      transition: { staggerChildren: step, delayChildren: delay },
    },
  };
}

/** Hover: lift 4 px. Pair with a `shadow-card-hover` class toggled by `group-hover`. */
export const hoverLift = { y: -4, transition: { duration: DURATION.base, ease: EASE_EXPO } };

/** Hover: grow to 102 %. */
export const hoverScale = { scale: 1.02, transition: { duration: DURATION.base, ease: EASE_EXPO } };

/** Hover: tilt 2° and lift, for the split-section mocks. */
export const hoverTilt = {
  rotate: 2,
  y: -6,
  transition: { duration: DURATION.slow, ease: EASE_EXPO },
};
