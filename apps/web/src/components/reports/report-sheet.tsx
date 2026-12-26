import { cn } from "@/lib/utils";

import { reportsCopy } from "./copy";

const copy = reportsCopy.sheet;

const TONE_VALUE: Record<string, string> = {
  good: "text-emerald-700 dark:text-emerald-300",
  bad: "text-rose-700 dark:text-rose-300",
  flat: "text-foreground",
};

const TONE_DOT: Record<string, string> = {
  good: "bg-emerald-500",
  bad: "bg-rose-500",
  flat: "bg-slate-400",
};

/**
 * The monthly report, drawn as the sheet of paper it is: a header, the five lines
 * an owner actually reads, and the week-by-week bar underneath them.
 *
 * Deliberately not a dashboard screenshot — a screenshot would carry Meta's and
 * Google's chrome, and would also imply figures we have not earned. The numbers
 * here belong to an invented clinic and the sheet says so, twice.
 */
export function ReportSheet() {
  const tallest = Math.max(...copy.chart.map((bar) => bar.value));

  return (
    <figure
      aria-label={copy.label}
      className="relative mx-auto w-full max-w-md rounded-[1.75rem] border border-border bg-card p-5 shadow-[0_34px_70px_-38px_rgb(15_23_42/0.6)] sm:p-6"
    >
      {/* the punched-sheet header: who it is for, which month */}
      <header className="flex items-start justify-between gap-3 border-b border-dashed border-border pb-4">
        <div className="min-w-0">
          <p className="font-display text-[17px] leading-6 font-extrabold tracking-tight text-foreground">
            {copy.business}
          </p>
          <p className="mt-0.5 truncate text-[12.5px] text-text-secondary">
            {copy.place} · {copy.period}
          </p>
        </div>
        <span className="shrink-0 rounded-pill bg-amber-100 px-2.5 py-1 text-[10.5px] font-bold tracking-[0.12em] text-amber-900 uppercase dark:bg-amber-400/15 dark:text-amber-200">
          {copy.sampleBadge}
        </span>
      </header>

      <p className="mt-4 text-[11px] font-bold tracking-[0.14em] text-text-secondary uppercase">
        {copy.headline}
      </p>

      <ul className="mt-2">
        {copy.rows.map((row) => (
          <li
            key={row.label}
            className="flex items-baseline justify-between gap-4 border-b border-border/70 py-2.5 last:border-b-0"
          >
            <span className="min-w-0">
              <span className="block text-[14px] leading-5 font-medium text-foreground">
                {row.label}
              </span>
              <span className="mt-0.5 flex items-center gap-1.5 text-[12px] leading-4 text-text-secondary">
                <span
                  aria-hidden="true"
                  className={cn("size-1.5 shrink-0 rounded-full", TONE_DOT[row.tone])}
                />
                {row.change}
              </span>
            </span>
            <span
              className={cn(
                "shrink-0 font-display text-[18px] leading-6 font-extrabold tabular-nums",
                TONE_VALUE[row.tone],
              )}
            >
              {row.value}
            </span>
          </li>
        ))}
      </ul>

      {/* four weeks, drawn rather than charted: no axis, no scale, nothing to misread */}
      <div className="bg-surface-muted mt-5 rounded-2xl px-4 py-3">
        <p className="text-[11px] font-bold tracking-[0.12em] text-text-secondary uppercase">
          {copy.chartLabel}
        </p>
        <div className="mt-3 flex h-20 items-end gap-3">
          {copy.chart.map((bar) => (
            <div key={bar.week} className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
              <span className="text-[11px] leading-3 font-bold text-text-secondary tabular-nums">
                {bar.value}
              </span>
              <span
                aria-hidden="true"
                className="w-full rounded-t-md bg-linear-to-t from-amber-500 to-amber-400 dark:from-amber-500/80 dark:to-amber-300/80"
                style={{ height: `${Math.round((bar.value / tallest) * 100)}%` }}
              />
              <span className="text-[10.5px] leading-3 font-medium text-text-secondary">
                {bar.week}
              </span>
            </div>
          ))}
        </div>
      </div>

      <figcaption className="mt-4 text-[12px] leading-5 text-text-secondary">
        {copy.footnote}
      </figcaption>
    </figure>
  );
}
