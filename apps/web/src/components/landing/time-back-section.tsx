import Link from "next/link";

import { landingCopy } from "@/app/(marketing)/copy";
import { Reveal } from "@/components/motion/reveal";
import { authLinks } from "@/components/site-header/nav-config";
import { fadeUp, stagger } from "@/lib/motion";

import { TimelineRing } from "./timeline-rings";

const copy = landingCopy.timeBack;

/** Dark panel: headline on the left, a four-step timeline with self-drawing rings on the right. */
export function TimeBackSection() {
  return (
    <section aria-labelledby="time-back-title" className="px-4 pt-20 lg:px-8 lg:pt-28">
      <div className="relative isolate mx-auto max-w-300 overflow-hidden rounded-3xl bg-surface-dark px-6 py-12 text-white sm:px-10 lg:px-16 lg:py-20">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-40 -right-20 -z-10 size-[480px] rounded-full bg-accent-600/30 blur-3xl motion-safe:animate-blob-drift-slow"
        />
        <div className="grid gap-12 lg:grid-cols-2 lg:items-center lg:gap-16">
          <Reveal variants={fadeUp}>
            <p className="text-[13px] font-semibold tracking-wide text-accent-300 uppercase">
              {copy.eyebrow}
            </p>
            <h2
              id="time-back-title"
              className="mt-3 font-display text-[32px] leading-10 font-extrabold tracking-[-0.02em] text-balance sm:text-[44px] sm:leading-[52px]"
            >
              {copy.title}
            </h2>
            <p className="mt-4 max-w-lg text-[16px] leading-7 text-white/75">{copy.subtitle}</p>
            <Link
              href={authLinks.signup}
              className="mt-8 inline-flex h-12 items-center rounded-pill bg-white px-6 text-[15px] font-semibold text-surface-dark transition-[transform,box-shadow] duration-250 ease-expo hover:-translate-y-0.5 hover:shadow-card-hover focus-visible:ring-2 focus-visible:ring-white/80 focus-visible:ring-offset-2 focus-visible:ring-offset-surface-dark focus-visible:outline-none"
            >
              {copy.cta}
            </Link>
          </Reveal>
          <Reveal
            variants={stagger(0.12)}
            role="list"
            aria-label={copy.timelineLabel}
            className="relative flex flex-col gap-8 before:absolute before:top-5 before:bottom-5 before:left-5 before:w-px before:bg-white/15"
          >
            {copy.steps.map((step, index) => (
              <Reveal
                key={step.day}
                variants={fadeUp}
                role="listitem"
                className="relative flex gap-4"
              >
                <TimelineRing index={index} />
                <div className="pt-1.5">
                  <p className="text-[12px] font-semibold tracking-wide text-accent-300 uppercase">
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
