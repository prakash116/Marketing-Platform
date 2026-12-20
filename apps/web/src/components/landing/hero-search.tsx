import { ArrowRight, Search } from "lucide-react";

import { landingCopy } from "@/app/(marketing)/copy";

import { HeroPlatformSelect } from "./hero-platform-select";

const copy = landingCopy.hero.search;

/**
 * The hero search: a plain GET form to `/creators`, so it works before hydration and needs no
 * client JavaScript for the query. The platform picker (a Radix select) posts its value travels as `?platform=` for the directory to honour.
 * The query is required and must hold more than whitespace, so an empty submit is stopped by
 * the browser's own validation instead of opening the unfiltered directory.
 */
export function HeroSearch() {
  return (
    <form
      action="/creators"
      method="get"
      role="search"
      aria-label={copy.label}
      className="group flex h-13 w-full items-center gap-1 rounded-pill bg-white p-1.5 shadow-float ring-1 ring-white/40 transition-shadow duration-150 focus-within:ring-4 focus-within:ring-accent-400/40 sm:h-14"
    >
      <HeroPlatformSelect />
      <span aria-hidden="true" className="mx-1 hidden h-6 w-px bg-accent-900/10 sm:block" />
      <Search
        aria-hidden="true"
        className="ml-1 size-4.5 shrink-0 text-accent-900/40 transition-colors group-focus-within:text-accent-600"
      />
      <label className="sr-only" htmlFor="hero-q">
        {copy.label}
      </label>
      <input
        id="hero-q"
        name="q"
        type="search"
        required
        pattern=".*\S.*"
        title={copy.emptyHint}
        autoComplete="off"
        maxLength={100}
        placeholder={copy.placeholder}
        className="h-full min-w-0 flex-1 bg-transparent px-2 text-[15px] text-accent-900 outline-none placeholder:text-accent-900/45"
      />
      <button
        type="submit"
        className="group/btn relative inline-flex h-full shrink-0 items-center justify-center gap-2 overflow-hidden rounded-pill bg-linear-to-r from-accent-600 via-accent-500 to-coral-500 px-4 text-[14px] font-semibold text-white shadow-[0_8px_20px_-6px_rgb(99_102_241/0.6)] transition-[transform,box-shadow] duration-200 hover:shadow-[0_10px_26px_-6px_rgb(255_122_89/0.55)] focus-visible:ring-2 focus-visible:ring-accent-400 focus-visible:ring-offset-2 focus-visible:outline-none active:scale-[0.97] sm:min-w-52 sm:px-6 sm:text-[15px]"
      >
        <span
          aria-hidden="true"
          className="absolute inset-0 -translate-x-full bg-linear-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 ease-out group-hover/btn:translate-x-full"
        />
        <Search className="relative size-4" aria-hidden="true" />
        <span className="sr-only relative sm:not-sr-only">{copy.submit}</span>
        <ArrowRight
          aria-hidden="true"
          className="relative hidden size-4 transition-transform duration-200 group-hover/btn:translate-x-1 sm:block"
        />
      </button>
    </form>
  );
}
