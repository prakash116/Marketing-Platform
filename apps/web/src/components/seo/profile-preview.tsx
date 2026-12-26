import { Check, MapPin, Star } from "lucide-react";

import { seoCopy as copy } from "./copy";

/**
 * The hero's card: a Google Business Profile kept complete, and one review with
 * the owner's reply underneath. The star row is decorative — the rating is given
 * to screen readers once, as text, rather than five repeated icon labels.
 *
 * Shows no ranking or rating average: where a business lands is not ours to promise.
 */
export function ProfilePreview() {
  const { preview } = copy;
  return (
    <aside aria-label={preview.label} className="relative mx-auto w-full max-w-md">
      <div className="overflow-hidden rounded-[1.75rem] bg-white shadow-[0_32px_70px_-28px_rgb(2_6_23/0.65)] ring-1 ring-black/5">
        <div className="flex items-center gap-3 border-b border-slate-200/80 bg-slate-50 px-4 py-3">
          <span className="grid size-8 place-items-center rounded-xl bg-linear-to-br from-accent-500 to-violet-500 text-white shadow-sm">
            <MapPin aria-hidden="true" className="size-4" />
          </span>
          <span className="text-[11px] font-bold tracking-[0.12em] text-slate-500 uppercase">
            {preview.eyebrow}
          </span>
          <span className="ml-auto truncate font-display text-[13.5px] font-bold text-slate-900">
            {preview.business}
          </span>
        </div>

        <div className="space-y-4 px-4 pt-4 pb-12">
          <p className="text-[11px] font-bold tracking-[0.1em] text-slate-500 uppercase">
            {preview.rowsLabel}
          </p>

          <ul className="space-y-2.5">
            {preview.rows.map((row) => (
              <li key={row.name} className="flex items-center gap-3">
                <span
                  aria-hidden="true"
                  className="grid size-6 shrink-0 place-items-center rounded-full bg-emerald-100 text-emerald-700"
                >
                  <Check className="size-3.5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[13.5px] font-semibold text-slate-900">
                    {row.name}
                  </span>
                  <span className="block truncate text-[11.5px] text-slate-500">{row.detail}</span>
                </span>
              </li>
            ))}
          </ul>

          <div className="rounded-2xl bg-slate-50 p-3.5 ring-1 ring-slate-200/80">
            <div className="flex items-center gap-2">
              <span aria-hidden="true" className="flex gap-0.5 text-amber-400">
                {[0, 1, 2, 3, 4].map((index) => (
                  <Star key={index} className="size-3.5 fill-current" />
                ))}
              </span>
              <span className="sr-only">{preview.reviewStars}</span>
              <span className="text-[11px] font-bold tracking-[0.1em] text-slate-500 uppercase">
                {preview.reviewLabel}
              </span>
            </div>
            <p className="mt-2 text-[13px] leading-5 text-slate-700">{preview.reviewText}</p>

            <div className="mt-3 border-l-2 border-accent-300 pl-3">
              <p className="text-[11px] font-bold tracking-[0.08em] text-accent-700 uppercase">
                {preview.replyLabel}
              </p>
              <p className="mt-1 text-[13px] leading-5 text-slate-700">{preview.replyText}</p>
            </div>
          </div>
        </div>
      </div>

      <p className="absolute -bottom-5 left-1/2 w-max max-w-[92%] -translate-x-1/2 rounded-pill bg-slate-900 px-4 py-2 text-center text-[12.5px] font-semibold text-white shadow-lg ring-1 ring-white/10">
        {preview.badge}
      </p>
    </aside>
  );
}
