import { isNewJob } from "@aurevia/shared";
import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { landingCopy } from "@/app/(marketing)/copy";
import { PublicJobCardView } from "@/components/jobs-board/public-job-card";
import { Reveal } from "@/components/motion/reveal";
import { getOpenJobs } from "@/lib/api/landing";
import { fadeUp, stagger } from "@/lib/motion";

const copy = landingCopy.jobs;
const COUNT = 4;

/**
 * The newest open jobs as the real board cards: a snap-scrolling row on phones, a four-up
 * grid from `lg`. Renders nothing when there are no open jobs or the API is down.
 */
export async function JobsStrip() {
  const jobs = await getOpenJobs(COUNT);
  if (!jobs?.length) return null;
  return (
    <section aria-labelledby="jobs-title" className="mx-auto max-w-300 px-4 pt-20 lg:px-8 lg:pt-28">
      <Reveal className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[13px] font-semibold tracking-wide text-accent-600 uppercase">
            {copy.eyebrow}
          </p>
          <h2
            id="jobs-title"
            className="mt-2 font-display text-[28px] leading-9 font-extrabold tracking-[-0.02em] text-foreground sm:text-[36px] sm:leading-11"
          >
            {copy.title}
          </h2>
        </div>
        <Link
          href="/jobs"
          className="inline-flex h-11 items-center gap-1.5 rounded-pill border border-border bg-card px-5 text-[14px] font-semibold text-foreground transition-colors hover:border-accent-600 hover:text-accent-700 focus-visible:ring-2 focus-visible:ring-accent-600 focus-visible:outline-none"
        >
          {copy.seeAll}
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </Reveal>
      <Reveal
        variants={stagger(0.08)}
        className="-mx-4 mt-8 flex snap-x snap-mandatory [scrollbar-width:none] gap-4 overflow-x-auto px-4 pb-2 lg:mx-0 lg:grid lg:grid-cols-4 lg:overflow-visible lg:px-0 [&::-webkit-scrollbar]:hidden"
        aria-label={copy.listLabel}
        role="list"
      >
        {jobs.map((job) => (
          <Reveal
            key={job.id}
            variants={fadeUp}
            role="listitem"
            className="w-[85vw] max-w-sm shrink-0 snap-start lg:w-auto lg:max-w-none"
          >
            <PublicJobCardView job={job} isNew={isNewJob(job.createdAt)} />
          </Reveal>
        ))}
      </Reveal>
    </section>
  );
}
