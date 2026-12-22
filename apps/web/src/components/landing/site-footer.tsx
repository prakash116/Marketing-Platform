import { ArrowUp, ArrowUpRight, Heart, MapPin, ShieldCheck } from "lucide-react";
import Link from "next/link";

import { landingCopy } from "@/app/(marketing)/copy";
import { Logo } from "@/components/brand/logo";

import type { Route } from "next";

const copy = landingCopy.footer;

/** Dot colour per link column heading, in order. */
const DOTS = ["bg-[#818cf8]", "bg-[#f472b6]", "bg-[#34d399]", "bg-[#fb923c]"] as const;

/**
 * Dark textured footer: brand block with trust badges, four link columns from `copy.ts`
 * (so they are easy to audit) and a bottom bar with a back-to-top link.
 */
export function SiteFooter() {
  const year = new Date().getFullYear();
  return (
    <footer
      aria-label={copy.label}
      className="relative isolate mt-20 overflow-hidden bg-[#0b0d1a] text-white lg:mt-28"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute inset-0 bg-linear-to-b from-[#12102a] via-[#0b0d1a] to-[#0b0d1a]" />
        <div className="absolute -top-40 left-1/4 size-[30rem] rounded-full bg-accent-600/25 blur-3xl motion-safe:animate-blob-drift" />
        <div className="absolute -right-32 -bottom-40 size-[28rem] rounded-full bg-coral-500/15 blur-3xl motion-safe:animate-blob-drift-slow" />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,rgb(255_255_255/0.035)_1px,transparent_1px),linear-gradient(to_bottom,rgb(255_255_255/0.035)_1px,transparent_1px)] mask-[linear-gradient(to_bottom,black,transparent_70%)] bg-[size:56px_56px]" />
        <div className="absolute inset-0 bg-noise opacity-[0.25] mix-blend-soft-light" />
        <div className="absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-accent-400 to-transparent" />
        <p className="absolute -bottom-10 left-1/2 -translate-x-1/2 font-display text-[22vw] leading-none font-extrabold tracking-tighter whitespace-nowrap text-white/[0.025] select-none lg:text-[200px]">
          AUREVIA
        </p>
      </div>
      <div className="mx-auto max-w-400 px-4 pt-14 pb-8 lg:w-[92%] lg:px-0 lg:pt-20">
        <div className="grid grid-cols-2 gap-10 lg:grid-cols-[minmax(0,2fr)_repeat(4,minmax(0,1fr))] lg:gap-8">
          <div className="col-span-2 lg:col-span-1">
            <Logo />
            <p className="mt-4 max-w-xs text-[14px] leading-6 text-white/65">{copy.tagline}</p>
            <ul className="mt-6 flex flex-wrap gap-2 text-[12px] font-semibold text-white/80">
              <li className="inline-flex items-center gap-1.5 rounded-pill border border-white/10 bg-white/5 px-3 py-1.5">
                <ShieldCheck aria-hidden="true" className="size-3.5 text-[#6ee7b7]" />
                {copy.badges.secure}
              </li>
              <li className="inline-flex items-center gap-1.5 rounded-pill border border-white/10 bg-white/5 px-3 py-1.5">
                <MapPin aria-hidden="true" className="size-3.5 text-[#fdba74]" />
                {copy.badges.local}
              </li>
            </ul>
          </div>
          {copy.columns.map((column, index) => (
            <nav key={column.title} aria-label={column.title}>
              <p className="inline-flex items-center gap-2 text-[12px] font-bold tracking-wider text-white uppercase">
                <span
                  aria-hidden="true"
                  className={`size-1.5 rounded-full ${DOTS[index % DOTS.length] ?? DOTS[0]}`}
                />
                {column.title}
              </p>
              <ul className="mt-4 flex flex-col gap-2.5">
                {column.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href as Route}
                      prefetch={false}
                      className="group/link inline-flex min-h-11 items-center gap-1 text-[14px] text-white/60 transition-colors hover:text-white focus-visible:rounded focus-visible:ring-2 focus-visible:ring-accent-400 focus-visible:outline-none lg:min-h-0"
                    >
                      {link.label}
                      <ArrowUpRight
                        aria-hidden="true"
                        className="size-3.5 -translate-x-1 opacity-0 transition-[opacity,transform] duration-200 group-hover/link:translate-x-0 group-hover/link:opacity-100"
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className="mt-14 flex flex-col gap-4 border-t border-white/10 pt-6 text-[13px] text-white/50 sm:flex-row sm:items-center sm:justify-between">
          <p>{copy.copyright(year)}</p>
          <p className="inline-flex items-center gap-1.5">
            <Heart aria-hidden="true" className="size-3.5 fill-coral-500 text-coral-500" />
            {copy.madeIn}
          </p>
          <a
            href="#top"
            className="group/top inline-flex w-fit items-center gap-2 rounded-pill border border-white/15 bg-white/5 px-3.5 py-1.5 font-semibold text-white/80 transition-colors hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-accent-400 focus-visible:outline-none"
          >
            {copy.backToTop}
            <ArrowUp
              aria-hidden="true"
              className="size-3.5 transition-transform duration-200 group-hover/top:-translate-y-0.5"
            />
          </a>
        </div>
      </div>
    </footer>
  );
}
