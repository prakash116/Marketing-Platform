import { Check, Clock3, ImageIcon, Sparkles } from "lucide-react";

import { socialCopy } from "./copy";

const copy = socialCopy.preview;

/** Aspect boxes for the three crops, in the order the copy lists them. */
const CROP_SHAPE = ["h-20 w-11", "h-20 w-20", "h-20 w-36"] as const;

/** Channel mark colours. Lettered badges, not logos: lucide dropped brand icons in v1. */
const CHANNEL_TONE = [
  "from-[#f472b6] to-[#d63a74]",
  "from-[#60a5fa] to-[#2b7de9]",
  "from-[#fb7185] to-[#e11d48]",
  "from-[#34d399] to-[#119c66]",
] as const;

/**
 * The illustration on the right of the social hero: one post, resized into three shapes
 * and sent to four channels.
 *
 * It carries the whole promise of the page in one picture — the crops show that nothing
 * has to be re-made per platform, and the channel rows show where it lands. Written as a
 * light card so it reads as a screenshot against the dark brand panel.
 */
export function PublishPreview() {
  return (
    <aside aria-label={copy.label} className="relative mx-auto w-full max-w-[400px] lg:max-w-none">
      <div className="overflow-hidden rounded-[1.75rem] bg-white shadow-[0_32px_70px_-28px_rgb(2_6_23/0.65)] ring-1 ring-black/5">
        <div className="flex items-center gap-2 border-b border-slate-200/80 bg-slate-50 px-4 py-3">
          <span
            aria-hidden="true"
            className="grid size-7 place-items-center rounded-lg bg-linear-to-br from-accent-500 to-violet-500 text-white"
          >
            <Sparkles className="size-3.5" />
          </span>
          <span className="text-[11px] font-bold tracking-[0.12em] text-slate-500 uppercase">
            {copy.eyebrow}
          </span>
          <span className="ml-auto truncate font-display text-[14px] font-bold text-slate-900">
            {copy.postTitle}
          </span>
        </div>

        <div className="space-y-4 px-4 py-4">
          <p className="text-[13.5px] leading-6 text-slate-700">{copy.caption}</p>

          <div>
            <p className="text-[11px] font-bold tracking-[0.1em] text-slate-500 uppercase">
              {copy.cropsLabel}
            </p>
            <ul className="mt-2 flex items-end gap-3">
              {copy.crops.map((crop, index) => (
                <li key={crop.ratio} className="text-center">
                  <span
                    aria-hidden="true"
                    className={`grid ${CROP_SHAPE[index] ?? CROP_SHAPE[1]} place-items-center rounded-lg bg-linear-to-br from-slate-200 to-slate-300 text-slate-500 ring-1 ring-slate-300/70`}
                  >
                    <ImageIcon className="size-4" />
                  </span>
                  <span className="mt-1.5 block text-[11px] font-bold text-slate-700">
                    {crop.ratio}
                  </span>
                  <span className="block text-[10.5px] text-slate-500">{crop.use}</span>
                </li>
              ))}
            </ul>
          </div>

          <ul className="space-y-1.5 border-t border-slate-200/80 pt-3">
            {copy.channels.map((channel, index) => {
              const scheduled = channel.status !== "Published";
              return (
                <li key={channel.name} className="flex items-center gap-3">
                  <span
                    aria-hidden="true"
                    className={`grid size-7 shrink-0 place-items-center rounded-lg bg-linear-to-br text-[10px] font-bold text-white ${CHANNEL_TONE[index] ?? CHANNEL_TONE[0]}`}
                  >
                    {channel.mark}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-semibold text-slate-900">
                      {channel.name}
                    </span>
                    <span className="block truncate text-[11.5px] text-slate-500">
                      {channel.detail}
                    </span>
                  </span>
                  <span
                    className={`inline-flex shrink-0 items-center gap-1 rounded-pill px-2 py-0.5 text-[11px] font-semibold ${
                      scheduled ? "bg-amber-50 text-amber-800" : "bg-emerald-50 text-emerald-800"
                    }`}
                  >
                    {scheduled ? (
                      <Clock3 aria-hidden="true" className="size-3" />
                    ) : (
                      <Check aria-hidden="true" className="size-3" />
                    )}
                    {channel.status}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      <p className="absolute -bottom-5 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-pill bg-slate-900 px-4 py-2 text-[12.5px] font-semibold whitespace-nowrap text-white shadow-[0_14px_30px_-12px_rgb(2_6_23/0.8)] ring-1 ring-white/10">
        <Sparkles aria-hidden="true" className="size-3.5 text-[#fcd34d]" />
        {copy.badge}
      </p>
    </aside>
  );
}
