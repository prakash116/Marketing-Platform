import { MapPin, Navigation, Phone, Star } from "lucide-react";

import { cn } from "@/lib/utils";

import { seoCopy as copy } from "./copy";

/**
 * The hero's illustration: a stylised neighbourhood map with a results list over it.
 *
 * Drawn here rather than screenshotted, so it carries none of Google's marks or
 * layout — it is our own picture of what local search looks like. The third
 * result is deliberately the incomplete one: that contrast is the page's argument.
 */
export function MapSearch() {
  const { map } = copy;
  return (
    <figure aria-label={map.label} className="relative">
      <div className="relative overflow-hidden rounded-[1.75rem] bg-[#dde7de] ring-1 ring-black/10 dark:bg-[#15211f] dark:ring-white/10">
        <Roads />

        {/* The searching customer, at the centre of the map. */}
        <span className="absolute top-[30%] left-[34%] flex size-4 items-center justify-center">
          <span className="absolute size-10 rounded-full bg-accent-500/20 motion-safe:animate-ping" />
          <span className="relative size-3.5 rounded-full border-2 border-white bg-accent-600 shadow-md" />
        </span>
        <span className="absolute top-[30%] left-[34%] mt-5 -ml-2 rounded-pill bg-white/90 px-2 py-0.5 text-[10px] font-bold text-slate-700 shadow-sm dark:bg-slate-900/90 dark:text-slate-200">
          {map.youLabel}
        </span>

        {/* Shop pins. The filled one is the business whose profile is in order. */}
        <Pin className="top-[20%] left-[62%]" tone="strong" />
        <Pin className="top-[52%] left-[74%]" tone="muted" />
        <Pin className="top-[62%] left-[22%]" tone="muted" />

        <div className="relative px-3 pt-36 pb-3 sm:px-4 sm:pt-44 sm:pb-4">
          <div className="rounded-2xl bg-white/95 p-3 shadow-[0_18px_40px_-20px_rgb(2_6_23/0.5)] ring-1 ring-black/5 backdrop-blur-sm dark:bg-slate-900/95 dark:ring-white/10">
            <p className="px-1 text-[10.5px] font-bold tracking-[0.12em] text-slate-500 uppercase dark:text-slate-400">
              {map.resultsLabel}
            </p>
            <ul className="mt-2 space-y-1">
              {map.results.map((result) => (
                <li
                  key={result.name}
                  className={cn(
                    "flex items-center gap-2.5 rounded-xl px-2 py-2",
                    result.highlight
                      ? "bg-accent-50 ring-1 ring-accent-200 dark:bg-accent-500/15 dark:ring-accent-400/30"
                      : "opacity-70",
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "grid size-7 shrink-0 place-items-center rounded-lg",
                      result.highlight
                        ? "bg-accent-600 text-white"
                        : "bg-slate-200 text-slate-500 dark:bg-slate-700 dark:text-slate-400",
                    )}
                  >
                    <MapPin className="size-3.5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-bold text-slate-900 dark:text-slate-100">
                      {result.name}
                    </span>
                    <span className="block truncate text-[11px] text-slate-600 dark:text-slate-300">
                      {result.meta}
                    </span>
                  </span>
                  {result.highlight ? (
                    <span aria-hidden="true" className="flex shrink-0 items-center gap-1">
                      <span className="grid size-6 place-items-center rounded-lg bg-emerald-100 text-emerald-700">
                        <Phone className="size-3" />
                      </span>
                      <span className="grid size-6 place-items-center rounded-lg bg-sky-100 text-sky-700">
                        <Navigation className="size-3" />
                      </span>
                    </span>
                  ) : null}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <figcaption className="mt-4 flex items-start gap-2 text-[13.5px] leading-6 text-text-secondary">
        <Star aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-amber-400" />
        {map.note}
      </figcaption>
    </figure>
  );
}

/** A map pin. `strong` is the complete profile; `muted` ones sit behind it. */
function Pin({ className, tone }: { className: string; tone: "strong" | "muted" }) {
  return (
    <span aria-hidden="true" className={cn("absolute", className)}>
      <span
        className={cn(
          "grid size-7 place-items-center rounded-full border-2 border-white shadow-md",
          tone === "strong" ? "bg-accent-600 text-white" : "bg-white text-slate-400",
        )}
      >
        <MapPin className="size-3.5" />
      </span>
    </span>
  );
}

/** The map itself: a few roads, a park and some blocks. Decorative only. */
function Roads() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 400 300"
      className="absolute inset-0 size-full"
      preserveAspectRatio="xMidYMid slice"
    >
      <rect width="400" height="300" className="fill-[#dde7de] dark:fill-[#15211f]" />
      <rect
        x="28"
        y="24"
        width="120"
        height="86"
        rx="8"
        className="fill-black/[0.07] dark:fill-white/[0.05]"
      />
      <rect
        x="246"
        y="46"
        width="128"
        height="70"
        rx="8"
        className="fill-black/[0.07] dark:fill-white/[0.05]"
      />
      <rect
        x="54"
        y="186"
        width="96"
        height="86"
        rx="8"
        className="fill-black/[0.07] dark:fill-white/[0.05]"
      />
      {/* a park, so the map reads as a neighbourhood rather than a grid */}
      <rect x="236" y="166" width="112" height="98" rx="14" className="fill-emerald-600/20" />
      <g className="stroke-white dark:stroke-white/25" strokeLinecap="round" fill="none">
        <path d="M0 140 H400" strokeWidth="14" />
        <path d="M172 0 V300" strokeWidth="12" />
        <path d="M0 236 H400" strokeWidth="7" />
        <path d="M296 0 V300" strokeWidth="7" />
        <path d="M66 0 V300" strokeWidth="5" />
        <path d="M0 64 H400" strokeWidth="5" />
      </g>
      <g className="stroke-amber-300/70" strokeLinecap="round" fill="none">
        <path d="M0 140 H400" strokeWidth="3" strokeDasharray="10 12" />
      </g>
    </svg>
  );
}
