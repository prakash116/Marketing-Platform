import { ArrowRight, Clock } from "lucide-react";
import Link from "next/link";

import { landingCopy } from "@/app/(marketing)/copy";
import { Reveal } from "@/components/motion/reveal";
import { authLinks } from "@/components/site-header/nav-config";
import { cn } from "@/lib/utils";

import { AccentTitle } from "./accent-title";
import { TimelineRing } from "./timeline-rings";

const copy = landingCopy.timeBack;

/** Accent per timeline step: day label colour and the glass card's left bar. */
const STEP_TONES = [
  { day: "text-[#a5b4fc]", bar: "from-[#818cf8] to-[#6366f1]" },
  { day: "text-[#f9a8d4]", bar: "from-[#f472b6] to-[#d63a74]" },
  { day: "text-[#fdba74]", bar: "from-[#fb923c] to-[#e8603f]" },
  { day: "text-[#6ee7b7]", bar: "from-[#34d399] to-[#119c66]" },
] as const;

/**
 * Dark textured panel: headline on the left, a four-step timeline on the right with
 * self-drawing rings and each step in a glass card with its own accent.
 */
export function TimeBackSection() {
  return (
    <section aria-labelledby="time-back-title" className="px-4 pt-20 lg:px-0 lg:pt-28">
      <div className="relative isolate mx-auto max-w-400 overflow-hidden rounded-3xl px-6 py-12 text-white ring-1 ring-white/10 sm:px-10 lg:w-[92%] lg:px-16 lg:py-20">
        {/* Backdrop: indigo-to-plum wash, glows, grid, dots, grain and a big clock face. */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute inset-0 bg-linear-to-br from-[#0f0c29] via-[#1e1b4b] to-[#3b1d3a]" />
          <div className="absolute -top-40 -right-20 size-[480px] rounded-full bg-accent-600/35 blur-3xl motion-safe:animate-blob-drift-slow" />
          <div className="absolute -bottom-40 -left-24 size-[420px] rounded-full bg-coral-500/25 blur-3xl motion-safe:animate-blob-drift" />
          <div className="absolute inset-0 bg-[linear-gradient(to_right,rgb(255_255_255/0.05)_1px,transparent_1px),linear-gradient(to_bottom,rgb(255_255_255/0.05)_1px,transparent_1px)] mask-[radial-gradient(ellipse_at_30%_40%,black,transparent_70%)] bg-[size:56px_56px]" />
          <div className="absolute inset-0 bg-dot-grid mask-[radial-gradient(ellipse_at_90%_90%,black_5%,transparent_45%)] text-white/[0.1]" />
          <div className="absolute inset-0 bg-noise opacity-[0.25] mix-blend-soft-light" />
          <div className="absolute top-1/2 -left-40 hidden size-[520px] -translate-y-1/2 rounded-full border border-white/[0.06] lg:block">
            <div className="absolute inset-10 rounded-full border border-dashed border-white/[0.06]" />
            <div className="absolute inset-24 rounded-full border border-white/[0.05]" />
            <div className="absolute top-1/2 left-1/2 h-px w-1/3 origin-left -rotate-45 bg-white/10" />
            <div className="absolute top-1/2 left-1/2 h-px w-1/4 origin-left rotate-[200deg] bg-white/10" />
          </div>
          <div className="absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-white/30 to-transparent" />
        </div>
        <div className="grid gap-12 lg:grid-cols-2 lg:items-center lg:gap-16">
          <Reveal>
            <p className="inline-flex items-center gap-2 rounded-pill border border-white/15 bg-white/10 px-3 py-1 text-[12px] font-bold tracking-wider text-white/85 uppercase backdrop-blur-sm">
              <Clock aria-hidden="true" className="size-3.5 text-[#fdba74]" />
              {copy.eyebrow}
            </p>
            <h2
              id="time-back-title"
              className="mt-4 font-display text-[32px] leading-10 font-extrabold tracking-[-0.02em] text-balance sm:text-[44px] sm:leading-[52px]"
            >
              <AccentTitle text={copy.title} accent={copy.accent} tone="light" />
            </h2>
            <p className="mt-4 max-w-lg text-[16px] leading-7 text-white/75">{copy.subtitle}</p>
            <Link
              href={authLinks.signup}
              className="group/cta mt-8 inline-flex h-12 items-center gap-1.5 rounded-pill bg-linear-to-r from-accent-500 via-[#8b5cf6] to-coral-500 px-6 text-[15px] font-semibold text-white shadow-[0_12px_30px_-10px_rgb(139_92_246/0.8)] transition-[transform,box-shadow] duration-250 ease-expo hover:-translate-y-0.5 hover:shadow-[0_16px_36px_-10px_rgb(255_122_89/0.7)] focus-visible:ring-2 focus-visible:ring-white/80 focus-visible:ring-offset-2 focus-visible:ring-offset-surface-dark focus-visible:outline-none"
            >
              {copy.cta}
              <ArrowRight
                aria-hidden="true"
                className="size-4 transition-transform duration-200 group-hover/cta:translate-x-0.5"
              />
            </Link>
          </Reveal>
          <Reveal
            group
            step={0.12}
            role="list"
            aria-label={copy.timelineLabel}
            className="relative flex flex-col gap-5 before:absolute before:top-5 before:bottom-5 before:left-5 before:w-px before:bg-linear-to-b before:from-[#818cf8] before:via-[#f472b6] before:to-[#34d399] before:opacity-40"
          >
            {copy.steps.map((step, index) => (
              <Reveal key={step.day} role="listitem" className="group/step relative flex gap-4">
                <TimelineRing index={index} />
                <div className="relative flex-1 overflow-hidden rounded-2xl border border-white/10 bg-white/[0.06] py-3.5 pr-4 pl-5 backdrop-blur-md transition-[transform,background-color,border-color] duration-300 group-hover/step:translate-x-1 group-hover/step:border-white/20 group-hover/step:bg-white/10">
                  <span
                    aria-hidden="true"
                    className={cn(
                      "absolute inset-y-3 left-0 w-1 rounded-r-full bg-linear-to-b",
                      STEP_TONES[index % STEP_TONES.length]?.bar,
                    )}
                  />
                  <p
                    className={cn(
                      "text-[12px] font-bold tracking-wider uppercase",
                      STEP_TONES[index % STEP_TONES.length]?.day,
                    )}
                  >
                    {step.day}
                  </p>
                  <p className="mt-0.5 text-[17px] leading-6 font-semibold">{step.title}</p>
                  <p className="mt-1 text-[14px] leading-6 text-white/70">{step.text}</p>
                </div>
              </Reveal>
            ))}
          </Reveal>
        </div>
      </div>
    </section>
  );
}
