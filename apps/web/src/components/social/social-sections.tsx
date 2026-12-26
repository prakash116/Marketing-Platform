import {
  BadgeCheck,
  Check,
  Crop,
  Image as ImageIcon,
  Plus,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import Image from "next/image";

import { AccentTitle } from "@/components/landing/accent-title";
import { Reveal } from "@/components/motion/reveal";
import { cn } from "@/lib/utils";

import { socialCopy as copy } from "./copy";

import type { LucideIcon } from "lucide-react";

/** Shared section heading. */
function Heading({
  id,
  eyebrow,
  title,
  accent,
  subtitle,
  icon: Icon,
}: {
  id: string;
  eyebrow: string;
  title: string;
  accent: string;
  subtitle?: string;
  icon: LucideIcon;
}) {
  return (
    <Reveal className="mx-auto max-w-2xl text-center">
      <p className="inline-flex items-center gap-2 rounded-pill border border-violet-600/20 bg-violet-50 px-3 py-1 text-[12px] font-bold tracking-wider text-violet-800 uppercase dark:border-violet-400/20 dark:bg-violet-400/10 dark:text-violet-300">
        <Icon aria-hidden="true" className="size-3.5" />
        {eyebrow}
      </p>
      <h2
        id={id}
        className="mt-4 font-display text-[30px] leading-9 font-extrabold tracking-[-0.02em] text-balance text-foreground sm:text-[42px] sm:leading-[50px]"
      >
        <AccentTitle text={title} accent={accent} />
      </h2>
      {subtitle ? (
        <p className="mt-4 text-[16px] leading-7 text-text-secondary">{subtitle}</p>
      ) : null}
    </Reveal>
  );
}

/** Each crop drawn at its real proportion, so the point is visible rather than stated. */
const CROP_BOX = ["aspect-9/16 w-28", "aspect-square w-44", "aspect-video w-72"] as const;

/** One post shown at its three real aspect ratios, side by side. */
export function CropsSection() {
  return (
    <section
      aria-labelledby="social-crops-title"
      className="mx-auto max-w-400 px-4 pt-20 lg:w-[92%] lg:px-0 lg:pt-28"
    >
      <Heading
        id="social-crops-title"
        eyebrow={copy.crops.eyebrow}
        title={copy.crops.title}
        accent={copy.crops.accent}
        subtitle={copy.crops.subtitle}
        icon={Crop}
      />

      <Reveal className="mx-auto mt-8 max-w-2xl rounded-2xl border border-border bg-card px-5 py-4 text-center text-[15px] leading-7 text-text-secondary">
        {copy.crops.caption}
      </Reveal>

      <Reveal
        group
        step={0.12}
        role="list"
        className="mt-10 flex flex-wrap items-end justify-center gap-8 sm:gap-12"
      >
        {copy.crops.items.map((item, index) => (
          <Reveal key={item.ratio} role="listitem" className="text-center">
            <span
              aria-hidden="true"
              className={cn(
                "grid place-items-center rounded-2xl bg-linear-to-br from-violet-200 to-fuchsia-200 text-violet-700 ring-1 ring-violet-900/10 dark:from-violet-500/25 dark:to-fuchsia-500/25 dark:text-violet-200 dark:ring-white/10",
                CROP_BOX[index] ?? CROP_BOX[1],
              )}
            >
              <ImageIcon className="size-6" />
            </span>
            <p className="mt-3 font-display text-[18px] font-extrabold text-foreground">
              {item.ratio}
            </p>
            <p className="text-[13.5px] font-medium text-foreground">{item.use}</p>
            <p className="mt-0.5 text-[12.5px] text-text-secondary">{item.where}</p>
          </Reveal>
        ))}
      </Reveal>

      <Reveal className="mt-10 flex justify-center">
        <p className="inline-flex max-w-2xl items-start gap-3 rounded-2xl border border-violet-600/20 bg-violet-50 px-4 py-3 text-[14px] leading-6 text-violet-900 dark:border-violet-400/20 dark:bg-violet-400/10 dark:text-violet-200">
          <Sparkles aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          {copy.crops.note}
        </p>
      </Reveal>
    </section>
  );
}

/** Tile tints and spans, so the grid reads as a feed rather than six equal boxes. */
const TILE = [
  { tone: "from-[#f472b6] to-[#be185d]", span: "md:col-span-2 md:row-span-2" },
  { tone: "from-[#818cf8] to-[#4338ca]", span: "" },
  { tone: "from-[#34d399] to-[#047857]", span: "" },
  { tone: "from-[#fbbf24] to-[#b45309]", span: "" },
  { tone: "from-[#22d3ee] to-[#0e7490]", span: "" },
  // full width, so the mosaic closes its last row instead of leaving two holes
  { tone: "from-[#a78bfa] to-[#6d28d9]", span: "md:col-span-4" },
] as const;

/** The six parts of the service, laid out as a feed: one big tile and five around it. */
export function HandleSection() {
  return (
    <section
      aria-labelledby="social-handle-title"
      className="relative isolate overflow-hidden py-20 lg:py-28"
    >
      <div aria-hidden="true" className="bg-surface-muted/70 absolute inset-0 -z-10" />
      <div className="mx-auto max-w-400 px-4 lg:w-[92%] lg:px-0">
        <Heading
          id="social-handle-title"
          eyebrow={copy.handle.eyebrow}
          title={copy.handle.title}
          accent={copy.handle.accent}
          subtitle={copy.handle.subtitle}
          icon={Sparkles}
        />

        <Reveal
          group
          step={0.07}
          role="list"
          className="mt-10 grid gap-4 md:auto-rows-fr md:grid-cols-4"
        >
          {copy.handle.items.map((item, index) => {
            const tile = TILE[index] ?? TILE[1];
            return (
              <Reveal
                key={item.title}
                role="listitem"
                className={cn(
                  "group relative flex flex-col overflow-hidden rounded-3xl border border-border bg-card p-6 transition-shadow duration-300 hover:shadow-[0_26px_50px_-28px_rgb(124_58_237/0.5)]",
                  tile.span,
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn("h-1.5 w-12 rounded-full bg-linear-to-r", tile.tone)}
                />
                <h3 className="mt-4 font-display text-[20px] leading-7 font-extrabold tracking-tight text-foreground">
                  {item.title}
                </h3>
                <p className="mt-2 text-[15px] leading-7 text-text-secondary">{item.text}</p>
                <span
                  aria-hidden="true"
                  className={cn(
                    "pointer-events-none absolute -right-20 -bottom-20 size-48 rounded-full bg-linear-to-br opacity-[0.1] blur-2xl transition-opacity duration-300 group-hover:opacity-25",
                    tile.tone,
                  )}
                />
              </Reveal>
            );
          })}
        </Reveal>
      </div>
    </section>
  );
}

/** Steps as a mosaic: the photo takes the first cell, the four steps fill the rest. */
export function StepsSection() {
  return (
    <section
      aria-labelledby="social-steps-title"
      className="mx-auto max-w-400 px-4 pt-20 lg:w-[92%] lg:px-0 lg:pt-28"
    >
      <Heading
        id="social-steps-title"
        eyebrow={copy.steps.eyebrow}
        title={copy.steps.title}
        accent={copy.steps.accent}
        subtitle={copy.steps.subtitle}
        icon={BadgeCheck}
      />

      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Reveal className="overflow-hidden rounded-3xl ring-1 ring-black/5 sm:col-span-2 lg:col-span-1 lg:row-span-2 dark:ring-white/10">
          <Image
            src="/images/landing/hero-agencies-v2.webp"
            alt={copy.steps.photo.alt}
            width={1448}
            height={1086}
            sizes="(min-width: 1024px) 32vw, (min-width: 640px) 92vw, 100vw"
            className="h-56 w-full object-cover lg:h-full lg:min-h-[22rem]"
          />
        </Reveal>

        <Reveal group step={0.08} role="list" className="contents">
          {copy.steps.items.map((item, index) => (
            <Reveal
              key={item.title}
              role="listitem"
              className="rounded-3xl border border-border bg-card p-6"
            >
              <span
                aria-hidden="true"
                className="grid size-9 place-items-center rounded-xl bg-linear-to-br from-violet-600 to-fuchsia-600 font-display text-[13px] font-extrabold text-white shadow-sm"
              >
                {String(index + 1).padStart(2, "0")}
              </span>
              <h3 className="mt-4 font-display text-[18px] leading-6 font-bold text-foreground">
                {item.title}
              </h3>
              <p className="mt-2 text-[14.5px] leading-6 text-text-secondary">{item.text}</p>
            </Reveal>
          ))}
        </Reveal>
      </div>

      <Reveal>
        <p className="mt-3 text-[14px] leading-6 text-text-secondary">{copy.steps.photo.caption}</p>
      </Reveal>

      <Reveal className="mt-8">
        <p className="flex max-w-3xl items-start gap-3 rounded-2xl border border-info-border bg-info-soft px-4 py-3 text-[14px] leading-6 text-info-soft-foreground">
          <ShieldCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          {copy.steps.note}
        </p>
      </Reveal>
    </section>
  );
}

/** Ownership as a compact strip rather than three more full cards. */
export function OwnershipSection() {
  return (
    <section
      aria-labelledby="social-ownership-title"
      className="mx-auto max-w-400 px-4 pt-20 lg:w-[92%] lg:px-0 lg:pt-28"
    >
      <Reveal className="rounded-3xl border border-border bg-card p-6 sm:p-8">
        <h2
          id="social-ownership-title"
          className="font-display text-[24px] leading-8 font-extrabold tracking-tight text-foreground sm:text-[28px]"
        >
          <AccentTitle text={copy.ownership.title} accent={copy.ownership.accent} />
        </h2>
        <p className="mt-2 max-w-2xl text-[15px] leading-7 text-text-secondary">
          {copy.ownership.subtitle}
        </p>
        <Reveal group step={0.08} role="list" className="mt-6 grid gap-5 sm:grid-cols-3">
          {copy.ownership.items.map((item) => (
            <Reveal key={item.title} role="listitem" className="flex gap-3">
              <span
                aria-hidden="true"
                className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300"
              >
                <Check className="size-3.5" />
              </span>
              <span className="min-w-0">
                <span className="block text-[15px] font-bold text-foreground">{item.title}</span>
                <span className="mt-0.5 block text-[14px] leading-6 text-text-secondary">
                  {item.text}
                </span>
              </span>
            </Reveal>
          ))}
        </Reveal>
      </Reveal>
    </section>
  );
}

/** Six questions as native `<details>`, in two columns. */
export function SocialFaqSection() {
  return (
    <section
      aria-labelledby="social-faq-title"
      className="mx-auto max-w-400 px-4 pt-20 lg:w-[92%] lg:px-0 lg:pt-28"
    >
      <Heading
        id="social-faq-title"
        eyebrow={copy.faq.eyebrow}
        title={copy.faq.title}
        accent={copy.faq.accent}
        subtitle={copy.faq.subtitle}
        icon={Plus}
      />
      <Reveal group step={0.05} className="mt-10 grid gap-3 md:grid-cols-2 md:items-start">
        {copy.faq.items.map((item) => (
          <Reveal key={item.q}>
            <details className="group rounded-2xl border border-border bg-card transition-colors duration-200 open:border-violet-600/30 hover:border-violet-600/30">
              <summary className="flex cursor-pointer list-none items-start gap-3 rounded-2xl px-5 py-4 text-[15.5px] leading-6 font-semibold text-foreground focus-visible:ring-2 focus-visible:ring-violet-600 focus-visible:outline-none [&::-webkit-details-marker]:hidden">
                <span className="flex-1">{item.q}</span>
                <span
                  aria-hidden="true"
                  className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-violet-50 text-violet-700 transition-transform duration-250 ease-expo group-open:rotate-45 dark:bg-violet-400/10 dark:text-violet-300"
                >
                  <Plus className="size-4" />
                </span>
              </summary>
              <p className="px-5 pb-5 text-[14.5px] leading-7 text-text-secondary">{item.a}</p>
            </details>
          </Reveal>
        ))}
      </Reveal>
    </section>
  );
}

/** FAQPage structured data for this page's questions. */
export function socialFaqJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: copy.faq.items.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };
}
