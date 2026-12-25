import { CheckCheck, Clock3 } from "lucide-react";

import { whatsappCopy } from "./copy";

const copy = whatsappCopy.preview;

/**
 * The illustration on the right of the WhatsApp hero: one real-looking chat where the
 * bot answers a customer at midnight with three tap-able replies.
 *
 * Deliberately the only green on the page. The design system picked indigo precisely
 * because WhatsApp and Meta own the greens, so green appears here and nowhere else,
 * where it reads as a screenshot rather than as our brand. The outgoing bubble uses
 * dark text on pale green (as WhatsApp itself does) so the contrast passes AA.
 */
export function ChatPreview() {
  return (
    <aside aria-label={copy.label} className="relative mx-auto w-full max-w-[400px] lg:max-w-none">
      <div className="overflow-hidden rounded-[1.75rem] bg-white shadow-[0_32px_70px_-28px_rgb(2_6_23/0.65)] ring-1 ring-black/5">
        {/* Chat header */}
        <div className="flex items-center gap-3 border-b border-slate-200/80 bg-slate-50 px-4 py-3">
          <span
            aria-hidden="true"
            className="grid size-10 shrink-0 place-items-center rounded-full bg-linear-to-br from-[#34d399] to-[#119c66] font-display text-[13px] font-extrabold text-white"
          >
            SS
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate font-display text-[15px] font-bold text-slate-900">
              {copy.businessName}
            </span>
            <span className="block truncate text-[12px] text-slate-500">{copy.status}</span>
          </span>
          <span
            aria-hidden="true"
            className="size-2.5 shrink-0 rounded-full bg-[#119c66] ring-4 ring-[#119c66]/15"
          />
        </div>

        {/* Chat body, on a faint dotted wallpaper */}
        <div className="relative space-y-3 px-4 pt-5 pb-12">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-dot-grid text-slate-900/[0.06]"
          />

          <p className="relative max-w-[80%] rounded-2xl rounded-tl-sm bg-slate-100 px-3.5 py-2.5 text-[14px] leading-6 text-slate-800">
            {copy.incoming}
          </p>

          <div className="relative ml-auto max-w-[86%]">
            <div className="overflow-hidden rounded-2xl rounded-tr-sm bg-[#d9fdd3] shadow-sm">
              <p className="px-3.5 py-2.5 text-[14px] leading-6 text-slate-900">
                {copy.outgoingLead}
              </p>
              <ul className="border-t border-black/5">
                {copy.buttons.map((label) => (
                  <li key={label} className="border-b border-black/5 last:border-b-0">
                    <span className="block px-3.5 py-2 text-center text-[13px] font-semibold text-[#1d7a5f]">
                      {label}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            <span className="mt-1 flex items-center justify-end gap-1 text-[11px] font-medium text-slate-500">
              <CheckCheck aria-hidden="true" className="size-3.5 text-[#2b7de9]" />
              {copy.delivered}
            </span>
          </div>
        </div>
      </div>

      {/* Floating proof chip: the point of the whole illustration is the timestamp. */}
      <p className="absolute -bottom-5 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-pill bg-slate-900 px-4 py-2 text-[12.5px] font-semibold text-white shadow-[0_14px_30px_-12px_rgb(2_6_23/0.8)] ring-1 ring-white/10">
        <Clock3 aria-hidden="true" className="size-3.5 text-[#6ee7b7]" />
        {copy.badge}
      </p>
    </aside>
  );
}
