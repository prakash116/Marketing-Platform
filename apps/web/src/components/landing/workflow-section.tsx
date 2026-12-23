import { landingCopy } from "@/app/(marketing)/copy";
import { Reveal } from "@/components/motion/reveal";
import { getFeaturedCreators, getFeaturedReviews, getOpenJobs } from "@/lib/api/landing";

import { AccentTitle } from "./accent-title";
import { BriefMock, ChatMock, DeliverMock, PayMock, ShortlistMock } from "./workflow-mocks";
import { WorkflowSteps } from "./workflow-steps";

const copy = landingCopy.workflow;

/**
 * "How it works": the five-step bar with a pastel panel per step. The right-hand mocks are
 * built on the server from live data (featured creators, the newest open job, a consented
 * review) and handed to the client bar as rendered nodes.
 */
export async function WorkflowSection() {
  const [creators, jobs, reviews] = await Promise.all([
    getFeaturedCreators(3),
    getOpenJobs(1),
    getFeaturedReviews(1),
  ]);
  const shortlist = creators ?? [];
  const lead = shortlist[0] ?? null;
  const panels = [
    <ShortlistMock key="find" creators={shortlist} />,
    <BriefMock key="brief" job={jobs?.[0] ?? null} creator={lead} />,
    <ChatMock key="chat" creator={lead} />,
    <PayMock key="pay" />,
    <DeliverMock key="deliver" review={reviews?.[0] ?? null} />,
  ];

  return (
    <section
      id="how-it-works"
      aria-labelledby="workflow-title"
      className="mx-auto max-w-400 px-4 pt-20 lg:w-[92%] lg:px-0 lg:pt-28"
    >
      <Reveal className="mx-auto max-w-2xl text-center">
        <p className="text-[13px] font-semibold tracking-wide text-accent-600 uppercase dark:text-accent-300">
          {copy.eyebrow}
        </p>
        <h2
          id="workflow-title"
          className="mt-3 font-display text-[32px] leading-10 font-extrabold tracking-[-0.02em] text-foreground sm:text-[44px] sm:leading-[52px]"
        >
          <AccentTitle text={copy.title} accent={copy.accent} />
        </h2>
        <p className="mt-4 text-[17px] leading-7 text-text-secondary">{copy.subtitle}</p>
      </Reveal>
      <Reveal className="mt-10" delay={0.1}>
        <WorkflowSteps steps={[...copy.steps]} panels={panels} />
      </Reveal>
    </section>
  );
}
