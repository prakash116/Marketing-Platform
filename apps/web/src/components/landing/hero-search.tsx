import { Search } from "lucide-react";

import { landingCopy } from "@/app/(marketing)/copy";

const copy = landingCopy.hero.search;

/**
 * The hero search: a plain GET form to `/creators`, so it works before hydration and needs no
 * client JavaScript. The platform value travels as `?platform=` for the directory to honour.
 */
export function HeroSearch() {
  return (
    <form
      action="/creators"
      method="get"
      role="search"
      aria-label={copy.label}
      className="flex h-16 w-full max-w-3xl items-center gap-2 rounded-pill bg-white p-2 shadow-float sm:h-18"
    >
      <label className="sr-only" htmlFor="hero-platform">
        {copy.platformLabel}
      </label>
      <select
        id="hero-platform"
        name="platform"
        defaultValue=""
        className="h-full shrink-0 rounded-pill bg-accent-50 px-3 text-[14px] font-semibold text-accent-800 outline-none focus-visible:ring-2 focus-visible:ring-accent-400 sm:px-4 dark:text-accent-100"
      >
        <option value="">{copy.platforms.any}</option>
        <option value="INSTAGRAM">{copy.platforms.INSTAGRAM}</option>
        <option value="YOUTUBE">{copy.platforms.YOUTUBE}</option>
      </select>
      <label className="sr-only" htmlFor="hero-q">
        {copy.label}
      </label>
      <input
        id="hero-q"
        name="q"
        type="search"
        autoComplete="off"
        maxLength={100}
        placeholder={copy.placeholder}
        className="h-full min-w-0 flex-1 bg-transparent px-2 text-[15px] text-accent-900 outline-none placeholder:text-accent-900/50 sm:text-[16px]"
      />
      <button
        type="submit"
        className="inline-flex h-full shrink-0 items-center gap-2 rounded-pill bg-accent-600 px-4 text-[15px] font-semibold text-white transition-colors duration-150 hover:bg-accent-700 focus-visible:ring-2 focus-visible:ring-accent-400 focus-visible:ring-offset-2 focus-visible:outline-none sm:px-6"
      >
        <Search className="size-4" aria-hidden="true" />
        <span className="sr-only sm:not-sr-only">{copy.submit}</span>
      </button>
    </form>
  );
}
