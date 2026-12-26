import { cn } from "@/lib/utils";

import { socialCopy as copy } from "./copy";

/** One dot per channel. Lettered badges elsewhere; here colour is enough. */
const TONE_DOT: Record<string, string> = {
  ig: "bg-[#e1306c]",
  fb: "bg-[#1877f2]",
  yt: "bg-[#ff0000]",
};

/**
 * A month of planned posts, as the calendar it is.
 *
 * The thing a business is actually buying here is not a tool — it is knowing
 * what goes out on the 20th before the 1st arrives. A grid says that in one
 * glance, and leaves the quiet days visibly quiet.
 */
export function PostCalendar() {
  const { calendar } = copy;
  const byDay = new Map<number, readonly string[]>(
    calendar.plan.map((entry) => [entry.day, entry.tones]),
  );
  // October 2025 starts on a Wednesday: two blanks so the columns line up.
  const leadingBlanks = 2;
  const days = Array.from({ length: 31 }, (_, index) => index + 1);

  return (
    <figure aria-label={calendar.label} className="mx-auto w-full max-w-md">
      <div className="overflow-hidden rounded-[1.75rem] bg-white/95 p-4 shadow-[0_32px_70px_-28px_rgb(2_6_23/0.7)] ring-1 ring-black/5 backdrop-blur-sm sm:p-5 dark:bg-slate-900/95 dark:ring-white/10">
        <div className="flex items-baseline justify-between">
          <p className="font-display text-[17px] font-extrabold tracking-tight text-slate-900 dark:text-slate-50">
            {calendar.month}
          </p>
          <p className="text-[10.5px] font-bold tracking-[0.1em] text-slate-500 uppercase dark:text-slate-400">
            {calendar.legendLabel}
          </p>
        </div>

        <ul className="mt-1.5 flex flex-wrap justify-end gap-x-3 gap-y-1">
          {calendar.legend.map((entry) => (
            <li
              key={entry.channel}
              className="flex items-center gap-1.5 text-[11px] font-medium text-slate-600 dark:text-slate-300"
            >
              <span
                aria-hidden="true"
                className={cn("size-2 rounded-full", TONE_DOT[entry.tone] ?? "bg-slate-400")}
              />
              {entry.channel}
            </li>
          ))}
        </ul>

        <div aria-hidden="true" className="mt-4 grid grid-cols-7 gap-1">
          {calendar.weekdays.map((label, index) => (
            <span
              key={`${label}-${index}`}
              className="pb-1 text-center text-[10.5px] font-bold text-slate-400 dark:text-slate-500"
            >
              {label}
            </span>
          ))}

          {Array.from({ length: leadingBlanks }, (_, index) => (
            <span key={`blank-${index}`} />
          ))}

          {days.map((day) => {
            const tones = byDay.get(day);
            const isHighlight = day === (calendar.highlightDay as number);
            return (
              <span
                key={day}
                className={cn(
                  "flex aspect-square flex-col items-center justify-center gap-1 rounded-lg text-[11px] font-semibold",
                  isHighlight
                    ? "bg-linear-to-br from-violet-600 to-fuchsia-600 text-white shadow-sm"
                    : tones
                      ? "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200"
                      : "text-slate-400 dark:text-slate-600",
                )}
              >
                {day}
                {tones ? (
                  <span className="flex gap-0.5">
                    {tones.map((tone) => (
                      <span
                        key={tone}
                        className={cn(
                          "size-1.5 rounded-full",
                          isHighlight ? "bg-white/90" : (TONE_DOT[tone] ?? "bg-slate-400"),
                        )}
                      />
                    ))}
                  </span>
                ) : (
                  <span className="size-1.5" />
                )}
              </span>
            );
          })}
        </div>

        <p className="mt-3 flex items-center justify-center gap-2 rounded-xl bg-violet-50 px-3 py-2 text-[12px] font-semibold text-violet-800 dark:bg-violet-500/15 dark:text-violet-200">
          <span aria-hidden="true" className="size-2 rounded-full bg-violet-600" />
          {calendar.highlightLabel} · {calendar.month} {calendar.highlightDay}
        </p>
      </div>

      <figcaption className="mt-4 text-[13.5px] leading-6 text-white/70">
        {calendar.footnote}
      </figcaption>
    </figure>
  );
}
