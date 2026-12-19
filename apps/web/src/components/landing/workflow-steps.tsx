"use client";

import { m, useInView } from "motion/react";
import { useCallback, useEffect, useId, useRef, useState } from "react";

import { landingCopy } from "@/app/(marketing)/copy";
import { panelIn } from "@/lib/motion";
import { cn } from "@/lib/utils";

import type { KeyboardEvent, ReactNode } from "react";

const copy = landingCopy.workflow;

/** Seconds a step stays before the bar moves on by itself. */
export const AUTO_ADVANCE_MS = 6_000;

export interface WorkflowStep {
  key: string;
  tab: string;
  title: string;
  body: string;
}

/** Pastel panel per step, in step order (Tailwind classes built from the `tint-*` tokens). */
const TINTS = [
  "bg-tint-lavender",
  "bg-tint-mint",
  "bg-tint-peach",
  "bg-tint-sky",
  "bg-tint-rose",
] as const;

/**
 * Where a key press moves the active step: arrows wrap, Home/End jump. Returns `current`
 * for keys the bar does not handle so the caller can let the event through.
 */
export function nextStepIndex(key: string, current: number, total: number): number {
  switch (key) {
    case "ArrowRight":
    case "ArrowDown":
      return (current + 1) % total;
    case "ArrowLeft":
    case "ArrowUp":
      return (current - 1 + total) % total;
    case "Home":
      return 0;
    case "End":
      return total - 1;
    default:
      return current;
  }
}

/**
 * The dark step bar (WAI-ARIA tabs with roving focus and arrow keys) above one pastel panel
 * that plays `panelIn` every time the step changes. Advances every 6 s while in view and not
 * hovered or focused; `panels[i]` is the live mock rendered on the right of step `i`.
 */
export function WorkflowSteps({ steps, panels }: { steps: WorkflowStep[]; panels: ReactNode[] }) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const baseId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const inView = useInView(rootRef, { amount: 0.4 });
  const total = steps.length;

  useEffect(() => {
    if (paused || !inView || total < 2) return;
    const timer = window.setInterval(() => {
      setActive((index) => (index + 1) % total);
    }, AUTO_ADVANCE_MS);
    return () => window.clearInterval(timer);
    // `active` restarts the countdown after a manual change.
  }, [paused, inView, total, active]);

  // Keep the active pill visible when the bar scrolls horizontally on phones. Only the
  // scroll container moves (never the page), and not on first paint.
  useEffect(() => {
    const tab = tabRefs.current[active];
    const track = tab?.parentElement?.parentElement;
    if (!tab || !track || active === 0) return;
    const left = tab.offsetLeft - (track.clientWidth - tab.offsetWidth) / 2;
    track.scrollTo({ left: Math.max(0, left), behavior: "smooth" });
  }, [active]);

  const onKeyDown = useCallback(
    (event: KeyboardEvent<HTMLElement>) => {
      const next = nextStepIndex(event.key, active, total);
      if (next === active && !["Home", "End"].includes(event.key)) return;
      event.preventDefault();
      setActive(next);
      tabRefs.current[next]?.focus();
    },
    [active, total],
  );

  const step = steps[active];
  if (!step) return null;

  return (
    <div
      ref={rootRef}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false);
      }}
    >
      <div className="-mx-4 [scrollbar-width:none] overflow-x-auto px-4 pb-2 lg:mx-0 lg:px-0 [&::-webkit-scrollbar]:hidden">
        <div
          role="tablist"
          aria-label={copy.tabsLabel}
          className="mx-auto flex w-max gap-1 rounded-pill bg-surface-dark p-1.5 shadow-card"
        >
          {steps.map((item, index) => {
            const selected = index === active;
            return (
              <button
                key={item.key}
                ref={(node) => {
                  tabRefs.current[index] = node;
                }}
                type="button"
                role="tab"
                id={`${baseId}-tab-${item.key}`}
                aria-selected={selected}
                aria-controls={`${baseId}-panel-${item.key}`}
                tabIndex={selected ? 0 : -1}
                onClick={() => setActive(index)}
                onKeyDown={onKeyDown}
                className={cn(
                  "inline-flex h-11 items-center gap-2 rounded-pill px-4 text-[14px] font-semibold whitespace-nowrap transition-[background-color,color] duration-250 ease-expo focus-visible:ring-2 focus-visible:ring-white/80 focus-visible:outline-none",
                  selected
                    ? "bg-white text-surface-dark"
                    : "text-white/70 hover:bg-white/10 hover:text-white",
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "inline-flex size-6 items-center justify-center rounded-full text-[12px] font-bold tabular-nums",
                    selected ? "bg-accent-600 text-white" : "bg-white/10 text-white/80",
                  )}
                >
                  {index + 1}
                </span>
                {item.tab}
              </button>
            );
          })}
        </div>
      </div>

      <m.div
        key={step.key}
        role="tabpanel"
        id={`${baseId}-panel-${step.key}`}
        aria-labelledby={`${baseId}-tab-${step.key}`}
        tabIndex={0}
        variants={panelIn}
        initial="hidden"
        animate="show"
        className={cn(
          "mt-6 grid min-h-[520px] gap-8 rounded-3xl p-6 sm:p-8 lg:min-h-[460px] lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:items-center lg:gap-12 lg:p-12",
          TINTS[active % TINTS.length],
        )}
      >
        <div>
          <p className="text-[13px] font-semibold tracking-wide text-accent-700 uppercase dark:text-accent-300">
            {copy.stepLabel(active + 1, total)}
          </p>
          <h3 className="mt-3 font-display text-[28px] leading-8 font-extrabold tracking-[-0.02em] text-foreground sm:text-[34px] sm:leading-10">
            {step.title}
          </h3>
          <p className="mt-4 max-w-md text-[16px] leading-7 text-text-secondary">{step.body}</p>
        </div>
        <div className="relative min-w-0">{panels[active]}</div>
      </m.div>
    </div>
  );
}
