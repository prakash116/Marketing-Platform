import { Globe, MapPin, MessageSquare, Phone, ThumbsUp } from "lucide-react";

import { adsCopy as copy } from "./copy";

/**
 * The two ad formats, drawn rather than screenshotted, so they carry none of
 * Meta's or Google's marks.
 *
 * They sit side by side because that contrast is the page's first argument: one
 * ad interrupts someone, the other answers someone. Nothing here quotes a price,
 * a click count or a result.
 */
export function AdPreviews() {
  const { ads } = copy;
  return (
    <div aria-label={ads.label} role="group" className="space-y-4">
      {/* A feed ad: picture first, business second, offer third. */}
      <article className="overflow-hidden rounded-2xl bg-white shadow-[0_24px_50px_-26px_rgb(2_6_23/0.6)] ring-1 ring-black/5">
        <div className="flex items-center gap-2.5 px-3.5 py-2.5">
          <span
            aria-hidden="true"
            className="grid size-8 shrink-0 place-items-center rounded-full bg-linear-to-br from-sky-500 to-indigo-600 text-[11px] font-bold text-white"
          >
            GD
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[12.5px] font-bold text-slate-900">
              {ads.feed.business}
            </span>
            <span className="block text-[10.5px] text-slate-500">{ads.feed.sponsored}</span>
          </span>
          <span className="shrink-0 rounded-pill bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
            {ads.feed.platform}
          </span>
        </div>

        <div
          aria-hidden="true"
          className="flex h-24 items-center justify-center bg-linear-to-br from-sky-100 via-indigo-100 to-violet-100"
        >
          <span className="rounded-pill bg-white/80 px-3 py-1 text-[10.5px] font-bold tracking-wide text-slate-600 uppercase">
            {ads.feed.kind}
          </span>
        </div>

        <div className="px-3.5 py-3">
          <p className="text-[13px] font-bold text-slate-900">{ads.feed.headline}</p>
          <p className="mt-1 text-[12px] leading-5 text-slate-600">{ads.feed.body}</p>
          <div className="mt-2.5 flex items-center gap-2">
            <span className="rounded-lg bg-indigo-600 px-3 py-1.5 text-[11.5px] font-bold text-white">
              {ads.feed.cta}
            </span>
            <ThumbsUp aria-hidden="true" className="size-3.5 text-slate-400" />
            <MessageSquare aria-hidden="true" className="size-3.5 text-slate-400" />
          </div>
        </div>
      </article>

      {/* A search ad: text first, because the person already typed the need. */}
      <article className="overflow-hidden rounded-2xl bg-white shadow-[0_24px_50px_-26px_rgb(2_6_23/0.6)] ring-1 ring-black/5">
        <div className="flex items-center gap-2 border-b border-slate-200/80 bg-slate-50 px-3.5 py-2.5">
          <Globe aria-hidden="true" className="size-3.5 shrink-0 text-slate-400" />
          <span className="min-w-0 flex-1 truncate text-[12px] text-slate-700">
            {ads.search.query}
          </span>
          <span className="shrink-0 rounded-pill bg-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-600">
            {ads.search.platform}
          </span>
        </div>

        <div className="px-3.5 py-3">
          <p className="flex items-center gap-1.5">
            <span className="rounded bg-slate-900 px-1.5 py-0.5 text-[9.5px] font-bold text-white">
              {ads.search.badge}
            </span>
            <span className="truncate text-[11px] text-slate-600">{ads.search.url}</span>
          </p>
          <p className="mt-1.5 text-[13.5px] leading-5 font-bold text-indigo-700">
            {ads.search.headline}
          </p>
          <p className="mt-1 text-[12px] leading-5 text-slate-600">{ads.search.body}</p>
          <ul className="mt-2.5 flex flex-wrap gap-1.5">
            {ads.search.links.map((link, index) => (
              <li
                key={link}
                className="flex items-center gap-1 rounded-pill bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700"
              >
                {index === 0 ? (
                  <Phone aria-hidden="true" className="size-3" />
                ) : index === 1 ? (
                  <MapPin aria-hidden="true" className="size-3" />
                ) : (
                  <MessageSquare aria-hidden="true" className="size-3" />
                )}
                {link}
              </li>
            ))}
          </ul>
        </div>
      </article>

      <p className="text-[13.5px] leading-6 text-white/70">{ads.note}</p>
    </div>
  );
}
