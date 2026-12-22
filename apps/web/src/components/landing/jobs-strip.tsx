import { isNewJob } from "@aurevia/shared";
import { ArrowRight, Briefcase } from "lucide-react";
import Link from "next/link";

import { landingCopy } from "@/app/(marketing)/copy";
import { PublicJobCardView } from "@/components/jobs-board/public-job-card";
import { Reveal } from "@/components/motion/reveal";
import { getOpenJobs } from "@/lib/api/landing";

import { AccentTitle } from "./accent-title";

const copy = landingCopy.jobs;
const COUNT = 4;

/**
 * The newest open jobs as the real board cards, on a textured mint-to-sky band with a live
 * badge: a snap-scrolling row on phones, a four-up grid from `lg`; each card gets a gradient
 * frame on hover. Renders nothing when there are no open jobs or the API is down.
 */
export async function JobsStrip() {
  const jobs = await getOpenJobs(COUNT);
  if (!jobs?.length) return null;
  return (
    <section
      aria-labelledby="jobs-title"
      className="mx-auto max-w-400 px-4 pt-20 lg:w-[92%] lg:px-0 lg:pt-28"
    >
      <div className="relative isolate overflow-hidden rounded-3xl px-4 py-8 ring-1 ring-accent-900/5 sm:px-8 sm:py-10 lg:px-10 lg:py-12 dark:ring-white/10">
        {/* Backdrop: mint-to-sky wash, two glows, a fading grid, dots and grain. */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute inset-0 bg-linear-to-br from-[#e6f8f0] via-[#f2f7ff] to-[#eef0ff] dark:from-[#12241f] dark:via-[#141b2e] dark:to-[#1b1d38]" />
          <div className="absolute -top-28 -left-20 size-96 rounded-full bg-[#6ee7b7]/35 blur-3xl motion-safe:animate-blob-drift dark:bg-[#10b981]/20" />
          <div className="absolute -right-24 -bottom-32 size-[28rem] rounded-full bg-[#93c5fd]/40 blur-3xl motion-safe:animate-blob-drift-slow dark:bg-[#3b82f6]/20" />
          <div className="absolute inset-0 bg-[linear-gradient(to_right,rgb(255_255_255/0.7)_1px,transparent_1px),linear-gradient(to_bottom,rgb(255_255_255/0.7)_1px,transparent_1px)] mask-[linear-gradient(to_bottom,black,transparent_45%)] bg-[size:40px_40px] dark:opacity-10" />
          <div className="absolute inset-0 bg-dot-grid mask-[radial-gradient(ellipse_at_85%_20%,black_5%,transparent_45%)] text-[#0f766e]/[0.12] dark:text-white/[0.1]" />
          <div className="absolute inset-0 bg-noise opacity-[0.2] mix-blend-soft-light" />
          <div className="absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-white to-transparent dark:via-white/20" />
        </div>

        <Reveal className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="inline-flex items-center gap-2 rounded-pill border border-white/80 bg-white/70 px-3 py-1 text-[12px] font-bold tracking-wider text-[#0f766e] uppercase shadow-sm backdrop-blur-sm dark:border-white/10 dark:bg-white/5 dark:text-[#5eead4]">
              <span aria-hidden="true" className="relative flex size-2">
                <span className="absolute inset-0 rounded-full bg-[#10b981] opacity-75 motion-safe:animate-ping" />
                <span className="relative size-2 rounded-full bg-[#10b981]" />
              </span>
              {copy.eyebrow}
            </p>
            <h2
              id="jobs-title"
              className="mt-3 font-display text-[28px] leading-9 font-extrabold tracking-[-0.02em] text-foreground sm:text-[36px] sm:leading-11"
            >
              <AccentTitle text={copy.title} accent={copy.accent} />
            </h2>
          </div>
          <Link
            href="/jobs"
            className="group/all inline-flex h-11 items-center gap-1.5 rounded-pill bg-foreground px-5 text-[14px] font-semibold text-background shadow-[0_10px_24px_-12px_rgb(15_23_42/0.6)] transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_28px_-12px_rgb(15_23_42/0.7)] focus-visible:ring-2 focus-visible:ring-accent-600 focus-visible:ring-offset-2 focus-visible:outline-none"
          >
            <Briefcase className="size-4" aria-hidden="true" />
            {copy.seeAll}
            <ArrowRight
              className="size-4 transition-transform duration-200 group-hover/all:translate-x-0.5"
              aria-hidden="true"
            />
          </Link>
        </Reveal>
        <Reveal
          group
          step={0.08}
          className="-mx-4 mt-8 flex snap-x snap-mandatory [scrollbar-width:none] gap-4 overflow-x-auto px-4 pt-1 pb-3 sm:-mx-8 sm:px-8 lg:mx-0 lg:grid lg:grid-cols-4 lg:overflow-visible lg:px-0 [&::-webkit-scrollbar]:hidden"
          aria-label={copy.listLabel}
          role="list"
        >
          {jobs.map((job) => (
            <Reveal
              key={job.id}
              role="listitem"
              className="w-[85vw] max-w-sm shrink-0 snap-start lg:w-auto lg:max-w-none"
            >
              {/* Gradient frame that lights up on hover around the shared board card. */}
              <div className="h-full rounded-[1.1rem] bg-white/60 p-[2px] shadow-[0_14px_32px_-20px_rgb(15_23_42/0.45)] transition-[transform,background-color,box-shadow] duration-300 hover:-translate-y-1 hover:bg-linear-to-br hover:from-[#34d399] hover:via-accent-400 hover:to-coral-400 hover:shadow-[0_22px_40px_-20px_rgb(99_102_241/0.5)] dark:bg-white/10 [&>*]:h-full">
                <PublicJobCardView job={job} isNew={isNewJob(job.createdAt)} />
              </div>
            </Reveal>
          ))}
        </Reveal>
      </div>
    </section>
  );
}
