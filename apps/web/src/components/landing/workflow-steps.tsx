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

/** Accent of each step's backdrop glows and rings, matching its tint. */
const GLOWS = [
  {
    a: "bg-[#8089ff]/35",
    b: "bg-[#ff9a80]/25",
    ring: "border-[#6366f1]/15",
    text: "text-[#6366f1]",
  },
  {
    a: "bg-[#34d399]/30",
    b: "bg-[#60a5fa]/20",
    ring: "border-[#119c66]/15",
    text: "text-[#119c66]",
  },
  {
    a: "bg-[#ff9a80]/35",
    b: "bg-[#fbbf24]/25",
    ring: "border-[#e8603f]/15",
    text: "text-[#e8603f]",
  },
  {
    a: "bg-[#60a5fa]/35",
    b: "bg-[#a78bfa]/25",
    ring: "border-[#2b7de9]/15",
    text: "text-[#2b7de9]",
  },
  {
    a: "bg-[#f472b6]/30",
    b: "bg-[#8089ff]/25",
    ring: "border-[#d63a74]/15",
    text: "text-[#d63a74]",
  },
] as const;

/** Decorative texture behind a step panel: glows, dot grid, grain, rings and a big step number. */
function PanelBackdrop({ index, number }: { index: number; number: number }) {
  const glow = GLOWS[index % GLOWS.length] ?? GLOWS[0];
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <div
        className={cn(
          "absolute -top-24 -left-20 size-80 rounded-full blur-3xl motion-safe:animate-blob-drift",
          glow.a,
        )}
      />
      <div
        className={cn(
          "absolute -right-16 -bottom-28 size-96 rounded-full blur-3xl motion-safe:animate-blob-drift-slow",
          glow.b,
        )}
      />
      <div className="absolute inset-0 bg-dot-grid mask-[radial-gradient(ellipse_at_70%_50%,black_10%,transparent_65%)] text-foreground/[0.09] dark:text-white/[0.08]" />
      <div className="absolute inset-0 bg-[repeating-linear-gradient(135deg,transparent_0_22px,rgb(255_255_255/0.22)_22px_23px)] mask-[linear-gradient(to_right,black,transparent_45%)] dark:bg-[repeating-linear-gradient(135deg,transparent_0_22px,rgb(255_255_255/0.03)_22px_23px)]" />
      <div className="absolute inset-0 bg-noise opacity-[0.22] mix-blend-soft-light" />
      {/* Concentric rings centred behind the mock. */}
      <div className="absolute top-1/2 right-[18%] hidden -translate-y-1/2 lg:block">
        {[220, 340, 460, 580].map((size) => (
          <span
            key={size}
            className={cn(
              "absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border",
              glow.ring,
            )}
            style={{ width: size, height: size }}
          />
        ))}
      </div>
      <span
        className={cn(
          "absolute -bottom-10 left-4 font-display text-[200px] leading-none font-extrabold tracking-tighter opacity-[0.07] select-none lg:left-10",
          glow.text,
        )}
      >
        {String(number).padStart(2, "0")}
      </span>
      <div className="absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-white to-transparent dark:via-white/20" />
    </div>
  );
}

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
          "relative isolate mt-6 grid min-h-[520px] gap-8 overflow-hidden rounded-3xl p-6 sm:p-8 lg:min-h-[460px] lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:items-center lg:gap-12 lg:p-12",
          TINTS[active % TINTS.length],
        )}
      >
        <PanelBackdrop index={active} number={active + 1} />
        <div>
          <p className="inline-flex items-center gap-2 rounded-pill border border-white/70 bg-white/60 px-3 py-1 text-[12px] font-bold tracking-wider text-accent-700 uppercase shadow-sm backdrop-blur-sm dark:border-white/10 dark:bg-white/5 dark:text-accent-300">
            <span
              aria-hidden="true"
              className="size-1.5 rounded-full bg-linear-to-r from-accent-500 to-coral-500"
            />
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
