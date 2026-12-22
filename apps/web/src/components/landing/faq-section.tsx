import { HelpCircle, MessageCircle, Plus } from "lucide-react";
import Link from "next/link";

import { landingCopy } from "@/app/(marketing)/copy";
import { Reveal } from "@/components/motion/reveal";
import { asRoute } from "@/components/site-header/nav-config";

import { AccentTitle } from "./accent-title";

const copy = landingCopy.faq;

/** `FAQPage` structured data for the six questions (rich results). */
export function faqJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: copy.items.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };
}

/** Number badge colours, cycled per question. */
const BADGES = [
  "from-[#818cf8] to-[#6366f1]",
  "from-[#f472b6] to-[#d63a74]",
  "from-[#34d399] to-[#119c66]",
  "from-[#fb923c] to-[#e8603f]",
  "from-[#60a5fa] to-[#2b7de9]",
  "from-[#a78bfa] to-[#7c3aed]",
] as const;

/**
 * Six questions as native `<details>` (no JS, keyboard and screen-reader friendly) on a
 * textured band: a sticky intro with a help card on the left from `lg`, numbered question
 * cards on the right, the plus turning to a cross when open.
 */
export function FaqSection() {
  return (
    <section
      aria-labelledby="faq-title"
      className="mx-auto max-w-400 px-4 pt-20 lg:w-[92%] lg:px-0 lg:pt-28"
    >
      <div className="relative isolate grid gap-10 overflow-hidden rounded-3xl px-4 py-12 ring-1 ring-accent-900/5 sm:px-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-14 lg:px-12 lg:py-16 dark:ring-white/10">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute inset-0 bg-linear-to-br from-[#f5f3ff] via-[#fdf7fb] to-[#eef8ff] dark:from-[#1b1d38] dark:via-[#1e1a2e] dark:to-[#141b2e]" />
          <div className="absolute -top-28 -left-20 size-96 rounded-full bg-[#c4b5fd]/45 blur-3xl motion-safe:animate-blob-drift dark:bg-[#8b5cf6]/20" />
          <div className="absolute -right-24 -bottom-32 size-[26rem] rounded-full bg-[#bae6fd]/50 blur-3xl motion-safe:animate-blob-drift-slow dark:bg-[#3b82f6]/15" />
          <div className="absolute inset-0 bg-dot-grid mask-[radial-gradient(ellipse_at_10%_90%,black_5%,transparent_50%)] text-accent-900/[0.08] dark:text-white/[0.08]" />
          <div className="absolute inset-0 bg-noise opacity-[0.2] mix-blend-soft-light" />
          <HelpCircle className="absolute -bottom-16 -left-16 size-72 text-accent-500/[0.06] dark:text-white/[0.03]" />
          <div className="absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-white to-transparent dark:via-white/20" />
        </div>

        <Reveal className="lg:sticky lg:top-28 lg:self-start">
          <p className="inline-flex items-center gap-2 rounded-pill border border-white/80 bg-white/70 px-3 py-1 text-[12px] font-bold tracking-wider text-accent-700 uppercase shadow-sm backdrop-blur-sm dark:border-white/10 dark:bg-white/5 dark:text-accent-300">
            <HelpCircle aria-hidden="true" className="size-3.5 text-coral-500" />
            {copy.eyebrow}
          </p>
          <h2
            id="faq-title"
            className="mt-4 font-display text-[32px] leading-10 font-extrabold tracking-[-0.02em] text-foreground sm:text-[40px] sm:leading-12"
          >
            <AccentTitle text={copy.title} accent={copy.accent} />
          </h2>
          <p className="mt-4 max-w-sm text-[16px] leading-7 text-text-secondary">{copy.subtitle}</p>
          <div className="mt-8 hidden max-w-sm rounded-2xl bg-linear-to-br from-[#1e1b4b] via-[#2e1065] to-[#3b1d3a] p-5 text-white shadow-[0_20px_40px_-20px_rgb(49_46_129/0.6)] lg:block">
            <span className="grid size-10 place-items-center rounded-xl bg-white/10">
              <MessageCircle aria-hidden="true" className="size-5 text-[#6ee7b7]" />
            </span>
            <p className="mt-4 font-display text-[17px] font-bold">{copy.help.title}</p>
            <p className="mt-1 text-[14px] leading-6 text-white/70">{copy.help.text}</p>
            <Link
              href={asRoute("/help")}
              prefetch={false}
              className="mt-4 inline-flex h-10 items-center rounded-pill bg-white px-4 text-[14px] font-semibold text-accent-900 transition-transform hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-white/80 focus-visible:outline-none"
            >
              {copy.help.cta}
            </Link>
          </div>
        </Reveal>

        <Reveal group step={0.05} className="flex flex-col gap-3">
          {copy.items.map((item, index) => (
            <Reveal key={item.q}>
              <details className="group rounded-2xl border border-white/80 bg-white/75 shadow-[0_10px_30px_-24px_rgb(15_23_42/0.5)] backdrop-blur-md transition-[background-color,box-shadow,border-color] duration-200 open:border-accent-200 open:bg-white open:shadow-[0_20px_40px_-24px_rgb(99_102_241/0.45)] hover:border-accent-200 dark:border-white/10 dark:bg-white/5 dark:open:border-white/20 dark:open:bg-white/10">
                <summary className="flex cursor-pointer list-none items-center gap-4 rounded-2xl px-5 py-4 text-[16px] leading-6 font-semibold text-foreground focus-visible:ring-2 focus-visible:ring-accent-600 focus-visible:outline-none [&::-webkit-details-marker]:hidden">
                  <span
                    aria-hidden="true"
                    className={`grid size-8 shrink-0 place-items-center rounded-xl bg-linear-to-br text-[12px] font-bold text-white shadow-sm ${BADGES[index % BADGES.length] ?? BADGES[0]}`}
                  >
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span className="flex-1">{item.q}</span>
                  <span
                    aria-hidden="true"
                    className="grid size-8 shrink-0 place-items-center rounded-full bg-accent-50 text-accent-700 transition-[transform,background-color,color] duration-250 ease-expo group-open:rotate-45 group-open:bg-accent-600 group-open:text-white dark:bg-white/10 dark:text-accent-300"
                  >
                    <Plus className="size-4" />
                  </span>
                </summary>
                <p className="pr-5 pb-5 pl-[4.25rem] text-[15px] leading-7 text-text-secondary">
                  {item.a}
                </p>
              </details>
            </Reveal>
          ))}
        </Reveal>
      </div>
    </section>
  );
}
