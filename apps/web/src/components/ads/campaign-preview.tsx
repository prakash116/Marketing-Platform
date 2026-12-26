import { Check, MessageSquare, Target } from "lucide-react";

import { adsCopy as copy } from "./copy";

/**
 * The hero's card: the setup checklist a campaign has before it goes live,
 * then the enquiry it produces. Deliberately shows no spend or result figures —
 * the page sells the setup, and invented numbers would be a promise we cannot
 * keep.
 */
export function CampaignPreview() {
  const { preview } = copy;
  return (
    <aside aria-label={preview.label} className="relative mx-auto w-full max-w-md">
      <div className="overflow-hidden rounded-[1.75rem] bg-white shadow-[0_32px_70px_-28px_rgb(2_6_23/0.65)] ring-1 ring-black/5">
        <div className="flex items-center gap-3 border-b border-slate-200/80 bg-slate-50 px-4 py-3">
          <span className="grid size-8 place-items-center rounded-xl bg-linear-to-br from-accent-500 to-violet-500 text-white shadow-sm">
            <Target aria-hidden="true" className="size-4" />
          </span>
          <span className="text-[11px] font-bold tracking-[0.12em] text-slate-500 uppercase">
            {preview.eyebrow}
          </span>
          <span className="ml-auto truncate font-display text-[14px] font-bold text-slate-900">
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

          <div className="flex items-start gap-3 rounded-2xl bg-[#d9fdd3] px-3.5 py-3 ring-1 ring-emerald-900/10">
            <span
              aria-hidden="true"
              className="grid size-7 shrink-0 place-items-center rounded-full bg-emerald-600 text-white"
            >
              <MessageSquare className="size-3.5" />
            </span>
            <span className="min-w-0">
              <span className="block text-[12px] font-bold text-emerald-900">
                {preview.leadLabel}
              </span>
              <span className="block text-[13px] leading-5 text-emerald-950/80">
                {preview.leadText}
              </span>
            </span>
          </div>
        </div>
      </div>

      <p className="absolute -bottom-5 left-1/2 w-max max-w-[92%] -translate-x-1/2 rounded-pill bg-slate-900 px-4 py-2 text-center text-[12.5px] font-semibold text-white shadow-lg ring-1 ring-white/10">
        {preview.badge}
      </p>
    </aside>
  );
}
