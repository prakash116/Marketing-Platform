"use client";

import { type CSSProperties, useEffect, useRef, useSyncExternalStore } from "react";

import { cn } from "@/lib/utils";

/*
 * Behind the hero: a wide, faint city line drawn with the design tokens, lit by the
 * active slide's colour. Two parallax layers follow the mouse on desktop; paper
 * lanterns sway on a slow loop. Reduced motion freezes everything in place.
 */

const REDUCED = "(prefers-reduced-motion: reduce)";
const subscribe = (onChange: () => void) => {
  if (typeof window.matchMedia !== "function") return () => {};
  const query = window.matchMedia(REDUCED);
  query.addEventListener("change", onChange);
  return () => {
    query.removeEventListener("change", onChange);
  };
};
const getReduced = () =>
  typeof window.matchMedia === "function" && window.matchMedia(REDUCED).matches;

/** Colour of the glow per slide, in slide order; cycles if there are more slides. */
const GLOWS = ["bg-primary/14", "bg-accent/16", "bg-success/14", "bg-info/14"] as const;

/** Rooftops of the far skyline, as [x, width, height] on a 1600-wide canvas. */
const FAR: [number, number, number][] = [
  [0, 70, 90],
  [84, 46, 140],
  [146, 90, 70],
  [250, 40, 180],
  [304, 110, 110],
  [430, 60, 60],
  [505, 80, 150],
  [600, 50, 95],
  [665, 120, 75],
  [800, 44, 200],
  [860, 90, 120],
  [965, 70, 65],
  [1050, 60, 165],
  [1125, 110, 85],
  [1250, 50, 130],
  [1315, 95, 70],
  [1425, 60, 110],
  [1500, 100, 150],
];

/** Nearer rooftops: fewer, taller, with little water tanks and dish antennas. */
const NEAR: [number, number, number][] = [
  [-20, 150, 60],
  [170, 110, 120],
  [320, 190, 50],
  [560, 130, 95],
  [740, 210, 45],
  [1000, 120, 130],
  [1160, 180, 55],
  [1380, 140, 100],
  [1560, 120, 75],
];

const LANTERNS = [560, 700, 840, 980, 1120, 1260, 1400, 1540];

export interface HeroBackdropProps {
  active: number;
  className?: string;
}

export function HeroBackdrop({ active, className }: HeroBackdropProps) {
  const root = useRef<HTMLDivElement>(null);
  const reduced = useSyncExternalStore(subscribe, getReduced, () => true);

  useEffect(() => {
    const element = root.current;
    if (reduced || !element || !window.matchMedia("(hover: hover)").matches) return;
    let frame = 0;
    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const x = (event.clientX / window.innerWidth - 0.5) * 2;
        element.style.setProperty("--px", x.toFixed(3));
      });
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
    };
  }, [reduced]);

  return (
    <div
      ref={root}
      aria-hidden="true"
      className={cn("pointer-events-none absolute inset-0 -z-10 overflow-hidden", className)}
    >
      {/* Sky: brand wash into the page, with the active slide's glow low on the horizon. */}
      <div className="absolute inset-0 bg-linear-to-b from-primary-soft via-primary-soft/60 to-background" />
      {GLOWS.map((glow, index) => (
        <div
          key={glow}
          className={cn(
            "absolute bottom-[12%] left-1/2 h-[420px] w-[70%] -translate-x-1/2 rounded-[100%] blur-3xl transition-opacity duration-1000",
            glow,
            index === active % GLOWS.length ? "opacity-100" : "opacity-0",
          )}
        />
      ))}

      {/* Far skyline, drifting the least. */}
      <Skyline
        roofs={FAR}
        className="text-primary/9 dark:text-primary-soft-foreground/14"
        style={{ translate: "calc(var(--px, 0) * -8px) 0" }}
        detail={false}
      />
      {/* Near skyline with rooftop clutter, drifting a little more. */}
      <Skyline
        roofs={NEAR}
        className="text-primary/13 dark:text-primary-soft-foreground/20"
        style={{ translate: "calc(var(--px, 0) * -18px) 0" }}
        detail
      />

      {/* Lanterns strung across the top, each on its own sway. */}
      <svg
        viewBox="0 0 1600 160"
        preserveAspectRatio="none"
        className="absolute inset-x-0 top-16 hidden h-[160px] w-full lg:top-18 lg:block"
        style={{ translate: "calc(var(--px, 0) * 10px) 0" }}
      >
        <path
          d="M480 10 Q 800 70 1120 28 T 1640 34"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          className="text-primary/20 dark:text-primary-soft-foreground/25"
        />
        {LANTERNS.map((x, index) => (
          <g
            key={x}
            className={cn(
              "origin-top",
              !reduced && "animate-sway",
              index % 3 === 0
                ? "text-accent/55"
                : index % 3 === 1
                  ? "text-primary/45"
                  : "text-warning/55",
            )}
            style={{
              transformOrigin: `${x}px ${lineY(x)}px`,
              animationDelay: `${(index * -0.7).toFixed(1)}s`,
              animationDuration: `${(3.6 + (index % 4) * 0.5).toFixed(1)}s`,
            }}
          >
            <line
              x1={x}
              y1={lineY(x)}
              x2={x}
              y2={lineY(x) + 26}
              stroke="currentColor"
              strokeWidth="1"
            />
            <ellipse cx={x} cy={lineY(x) + 25} rx="6.5" ry="9" fill="currentColor" />
            <rect x={x - 3} y={lineY(x) + 33} width="6" height="3" rx="1" fill="currentColor" />
          </g>
        ))}
      </svg>

      {/* Ground haze so the skyline sinks into the page rather than ending in a line. */}
      <div className="absolute inset-x-0 bottom-0 h-40 bg-linear-to-t from-background to-transparent" />
    </div>
  );
}

/** Height of the lantern string at x, matching the path above closely enough. */
function lineY(x: number): number {
  const t = (x - 480) / 1160;
  return 22 + Math.sin(t * Math.PI) * 24 - Math.sin(t * Math.PI * 2) * 8;
}

function Skyline({
  roofs,
  detail,
  className,
  style,
}: {
  roofs: [number, number, number][];
  detail: boolean;
  className: string;
  style: CSSProperties;
}) {
  return (
    <svg
      viewBox="0 0 1600 260"
      preserveAspectRatio="xMidYMax slice"
      className={cn("absolute inset-x-0 bottom-0 h-[34%] w-full fill-current", className)}
      style={style}
    >
      {roofs.map(([x, w, h]) => (
        <g key={`${x}-${w}`}>
          <rect x={x} y={260 - h} width={w} height={h} />
          {detail ? (
            <>
              <rect x={x + w * 0.2} y={260 - h - 14} width={w * 0.22} height={14} rx="2" />
              <circle cx={x + w * 0.75} cy={260 - h - 6} r="7" />
              <rect x={x + w * 0.74} y={260 - h - 6} width="2" height="8" />
            </>
          ) : null}
          {/* Windows: a sparse grid so the block reads as a building, not a bar. */}
          {Array.from({ length: Math.max(1, Math.floor(h / 26)) }, (_, row) =>
            Array.from({ length: Math.max(1, Math.floor(w / 24)) }, (_, col) =>
              (row + col) % 3 === 0 ? null : (
                <rect
                  key={`${row}-${col}`}
                  x={x + 8 + col * 24}
                  y={260 - h + 10 + row * 26}
                  width="8"
                  height="10"
                  className="fill-background/70"
                />
              ),
            ),
          )}
        </g>
      ))}
    </svg>
  );
}
