import { ArrowRight, Check, CalendarDays } from "lucide-react";
import Link from "next/link";

import { AccentTitle } from "@/components/landing/accent-title";
import { authLinks } from "@/components/site-header/nav-config";

import { socialCopy } from "./copy";
import { PostCalendar } from "./post-calendar";

const copy = socialCopy.hero;

/**
 * Top of /features/social.
 *
 * The right-hand side is a month, not a product card: what a shop is really
 * buying is knowing on the 1st what goes out on the 20th.
 *
 * `?ref=` on the sign-up link records which CTA sent the visitor.
 */
export function SocialHero() {
  return (
    <section className="relative px-4 lg:px-0">
      <div className="relative isolate mx-auto max-w-400 overflow-hidden rounded-b-3xl text-white lg:w-[92%] lg:rounded-3xl">
        <Backdrop />

        <div className="relative grid gap-12 px-5 pt-12 pb-14 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,420px)] lg:items-center lg:gap-16 lg:px-14 lg:pt-16 lg:pb-16">
          <div className="max-w-2xl">
            <span className="inline-flex h-8 items-center gap-2 rounded-pill border border-white/20 bg-white/10 px-3.5 text-[11px] font-bold tracking-[0.14em] uppercase backdrop-blur-sm">
              <CalendarDays className="size-3.5 text-[#fcd34d]" aria-hidden="true" />
              {copy.eyebrow}
            </span>

            <h1 className="mt-5 font-display text-[40px] leading-[1.02] font-extrabold tracking-[-0.03em] text-balance sm:text-[54px] lg:text-[60px]">
              <AccentTitle text={copy.title} accent={copy.accent} tone="light" />
            </h1>
            <p className="mt-6 max-w-xl text-[16px] leading-7 text-white/75 sm:text-[18px] sm:leading-8">
              {copy.intro}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href={`${authLinks.signup}?ref=social`}
                className="group inline-flex h-12 items-center gap-2 rounded-pill bg-white px-6 text-[15px] font-semibold text-violet-900 shadow-[0_16px_30px_-14px_rgb(0_0_0/0.6)] transition hover:-translate-y-px focus-visible:ring-2 focus-visible:ring-white/80 focus-visible:ring-offset-2 focus-visible:ring-offset-[#2a0f3f] focus-visible:outline-none"
              >
                {copy.primary}
                <ArrowRight
                  className="size-4 transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
              <a
                href="#social-handle-title"
                className="inline-flex h-12 items-center gap-2 rounded-pill border border-white/30 bg-white/10 px-6 text-[15px] font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-white/80 focus-visible:outline-none"
              >
                {copy.secondary}
              </a>
            </div>

            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2">
              {copy.pills.map((pill) => (
                <li
                  key={pill}
                  className="inline-flex items-center gap-2 text-[13.5px] font-medium text-white/70"
                >
                  <Check className="size-4 text-[#f0abfc]" aria-hidden="true" />
                  {pill}
                </li>
              ))}
            </ul>
          </div>

          <PostCalendar />
        </div>
      </div>
    </section>
  );
}

function Backdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <div className="absolute inset-0 bg-linear-to-br from-[#2a0f3f] via-[#5b1d78] via-50% to-[#c026d3]" />
      <div className="absolute -top-28 right-[14%] size-[420px] rounded-full bg-[#fb7185]/30 blur-3xl motion-safe:animate-blob-drift" />
      <div className="absolute -bottom-36 -left-16 size-[400px] rounded-full bg-[#818cf8]/30 blur-3xl motion-safe:animate-blob-drift-slow" />
      {/* a faint grid, echoing the calendar beside it */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,rgb(255_255_255/0.07)_1px,transparent_1px),linear-gradient(to_bottom,rgb(255_255_255/0.07)_1px,transparent_1px)] [mask-image:linear-gradient(to_bottom_right,black,transparent_70%)] bg-size-[44px_44px]" />
      <div className="absolute inset-0 bg-noise opacity-[0.16] mix-blend-overlay" />
    </div>
  );
}
