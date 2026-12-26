import { CheckCheck, Clock3 } from "lucide-react";

import { whatsappCopy } from "./copy";

const copy = whatsappCopy.preview;

/**
 * The chat inside the hero's phone: the bot answers a customer at midnight with
 * three tap-able replies.
 *
 * Deliberately the only green on the page. The design system picked indigo
 * precisely because WhatsApp and Meta own the greens, so green appears here and
 * nowhere else, where it reads as a screenshot rather than as our brand. The
 * outgoing bubble uses dark text on pale green (as WhatsApp itself does) so the
 * contrast passes AA.
 *
 * Fills whatever it is placed in — PhoneFrame supplies the shape and shadow.
 */
export function ChatPreview() {
  return (
    <aside aria-label={copy.label} className="flex flex-col">
      {/* Chat header */}
      <div className="flex items-center gap-3 bg-[#0d2a21] px-4 pt-7 pb-3">
        <span
          aria-hidden="true"
          className="grid size-9 shrink-0 place-items-center rounded-full bg-linear-to-br from-[#34d399] to-[#119c66] font-display text-[12px] font-extrabold text-white"
        >
          SS
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-display text-[14px] font-bold text-white">
            {copy.businessName}
          </span>
          <span className="block truncate text-[11.5px] text-emerald-200/80">{copy.status}</span>
        </span>
      </div>

      {/* Chat body, on the faint wallpaper every messaging app uses */}
      <div className="relative space-y-3 bg-[#efe7dd] px-3.5 pt-4 pb-5 dark:bg-[#0f1a16]">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgb(15_23_42/0.07)_1px,transparent_1px)] bg-size-[14px_14px] dark:bg-[radial-gradient(rgb(255_255_255/0.05)_1px,transparent_1px)]"
        />

        <p className="relative max-w-[82%] rounded-2xl rounded-tl-sm bg-white px-3 py-2 text-[13.5px] leading-5 text-slate-800 shadow-sm dark:bg-[#1f2c28] dark:text-slate-100">
          {copy.incoming}
        </p>

        <div className="relative ml-auto max-w-[88%]">
          <div className="overflow-hidden rounded-2xl rounded-tr-sm bg-[#d9fdd3] shadow-sm">
            <p className="px-3 py-2 text-[13.5px] leading-5 text-slate-900">{copy.outgoingLead}</p>
            <ul className="border-t border-black/5">
              {copy.buttons.map((label) => (
                <li key={label} className="border-b border-black/5 last:border-b-0">
                  <span className="block px-3 py-2 text-center text-[12.5px] font-semibold text-[#1d7a5f]">
                    {label}
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <span className="mt-1 flex items-center justify-end gap-1 text-[10.5px] font-medium text-slate-500 dark:text-slate-400">
            <CheckCheck aria-hidden="true" className="size-3 text-[#2b7de9]" />
            {copy.delivered}
          </span>
        </div>

        {/* The point of the whole illustration is the timestamp. */}
        <p className="relative mx-auto flex w-max max-w-full items-center gap-1.5 rounded-pill bg-slate-900 px-3 py-1.5 text-[11px] font-semibold text-white shadow-md">
          <Clock3 aria-hidden="true" className="size-3 shrink-0 text-[#6ee7b7]" />
          {copy.badge}
        </p>
      </div>
    </aside>
  );
}
