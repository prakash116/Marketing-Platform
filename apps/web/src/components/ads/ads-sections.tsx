import {
  BadgeCheck,
  Clapperboard,
  CreditCard,
  Gauge,
  LineChart,
  MapPin,
  MessageSquare,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Unlock,
  Workflow,
} from "lucide-react";
import Image from "next/image";

import { AccentTitle } from "@/components/landing/accent-title";
import { Reveal } from "@/components/motion/reveal";
import { cn } from "@/lib/utils";

import { adsCopy as copy } from "./copy";

import type { LucideIcon } from "lucide-react";

/** Shared section heading: eyebrow pill, accented title, optional subtitle. */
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
      <p className="inline-flex items-center gap-2 rounded-pill border border-border bg-card px-3 py-1 text-[12px] font-bold tracking-wider text-accent-700 uppercase dark:text-accent-300">
        <Icon aria-hidden="true" className="size-3.5" />
        {eyebrow}
      </p>
      <h2
        id={id}
        className="mt-4 font-display text-[32px] leading-10 font-extrabold tracking-[-0.02em] text-balance text-foreground sm:text-[44px] sm:leading-[52px]"
      >
        <AccentTitle text={title} accent={accent} />
      </h2>
      {subtitle ? (
        <p className="mt-4 text-[16px] leading-7 text-text-secondary">{subtitle}</p>
      ) : null}
    </Reveal>
  );
}

const OWNERSHIP_ICONS: readonly LucideIcon[] = [CreditCard, BadgeCheck, Unlock];

/** Answers the first objection an ads page raises: whose account, and whose money. */
export function OwnershipSection() {
  return (
    <section
      aria-labelledby="ads-ownership-title"
      className="mx-auto max-w-400 px-4 pt-24 lg:w-[92%] lg:px-0 lg:pt-32"
    >
      <Heading
        id="ads-ownership-title"
        eyebrow={copy.ownership.eyebrow}
        title={copy.ownership.title}
        accent={copy.ownership.accent}
        subtitle={copy.ownership.subtitle}
        icon={ShieldCheck}
      />
      <Reveal group step={0.1} role="list" className="mt-10 grid gap-5 lg:grid-cols-3">
        {copy.ownership.items.map((item, index) => {
          const Icon = OWNERSHIP_ICONS[index] ?? BadgeCheck;
          return (
            <Reveal
              key={item.title}
              role="listitem"
              className="relative overflow-hidden rounded-3xl border border-border bg-card p-6 shadow-[0_18px_40px_-28px_rgb(15_23_42/0.4)] sm:p-7"
            >
              <span
                aria-hidden="true"
                className="absolute inset-x-0 top-0 h-1 bg-linear-to-r from-accent-500 to-violet-500"
              />
              <span className="flex size-12 items-center justify-center rounded-2xl bg-linear-to-br from-accent-500 to-violet-500 text-white shadow-md">
                <Icon className="size-6" aria-hidden="true" />
              </span>
              <h3 className="mt-5 font-display text-[20px] leading-7 font-extrabold tracking-tight text-foreground">
                {item.title}
              </h3>
              <p className="mt-2 text-[15px] leading-7 text-text-secondary">{item.text}</p>
            </Reveal>
          );
        })}
      </Reveal>
    </section>
  );
}

const SETUP_ICONS: readonly LucideIcon[] = [
  CreditCard,
  Gauge,
  MapPin,
  Clapperboard,
  Search,
  MessageSquare,
];

/** Card tints, cycled so six cards never sit next to a twin. */
const SETUP_TONES = [
  "from-[#818cf8] to-[#6366f1]",
  "from-[#34d399] to-[#119c66]",
  "from-[#60a5fa] to-[#2b7de9]",
  "from-[#f472b6] to-[#d63a74]",
  "from-[#fb923c] to-[#e8603f]",
  "from-[#a78bfa] to-[#7c3aed]",
] as const;

/** The six pieces of the setup: account, tracking, audiences, creatives, campaigns, destination. */
export function SetupSection() {
  return (
    <section
      aria-labelledby="ads-setup-title"
      className="mx-auto max-w-400 px-4 pt-24 lg:w-[92%] lg:px-0 lg:pt-32"
    >
      <Heading
        id="ads-setup-title"
        eyebrow={copy.setup.eyebrow}
        title={copy.setup.title}
        accent={copy.setup.accent}
        subtitle={copy.setup.subtitle}
        icon={Sparkles}
      />
      <Reveal
        group
        step={0.07}
        role="list"
        className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
      >
        {copy.setup.items.map((item, index) => {
          const Icon = SETUP_ICONS[index] ?? CreditCard;
          const tone = SETUP_TONES[index % SETUP_TONES.length] ?? SETUP_TONES[0];
          return (
            <Reveal
              key={item.title}
              role="listitem"
              className="group relative h-full overflow-hidden rounded-3xl border border-border bg-card p-6 shadow-[0_18px_40px_-28px_rgb(15_23_42/0.4)] transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-[0_26px_50px_-28px_rgb(99_102_241/0.5)]"
            >
              <span
                aria-hidden="true"
                className={cn(
                  "absolute -top-16 -right-16 size-40 rounded-full bg-linear-to-br opacity-[0.12] blur-2xl transition-opacity duration-300 group-hover:opacity-25",
                  tone,
                )}
              />
              <span
                className={cn(
                  "relative flex size-12 items-center justify-center rounded-2xl bg-linear-to-br text-white shadow-md",
                  tone,
                )}
              >
                <Icon className="size-6" aria-hidden="true" />
              </span>
              <h3 className="relative mt-5 font-display text-[20px] leading-7 font-extrabold tracking-tight text-foreground">
                {item.title}
              </h3>
              <p className="relative mt-2 text-[15px] leading-7 text-text-secondary">{item.text}</p>
            </Reveal>
          );
        })}
      </Reveal>
    </section>
  );
}

/** Four steps from the goal call to a live campaign, then the approval note. */
export function StepsSection() {
  return (
    <section
      aria-labelledby="ads-steps-title"
      className="mx-auto max-w-400 px-4 pt-24 lg:w-[92%] lg:px-0 lg:pt-32"
    >
      <div className="relative isolate overflow-hidden rounded-3xl px-4 py-12 ring-1 ring-accent-900/5 sm:px-8 lg:px-12 lg:py-16 dark:ring-white/10">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute inset-0 bg-linear-to-br from-[#eef2ff] via-[#f6f4ff] to-[#fff7ed] dark:from-[#151a35] dark:via-[#1d1b38] dark:to-[#2a1f24]" />
          <div className="absolute -top-28 -left-20 size-96 rounded-full bg-[#a5b4fc]/45 blur-3xl motion-safe:animate-blob-drift dark:bg-[#6366f1]/20" />
          <div className="absolute -right-24 -bottom-32 size-[26rem] rounded-full bg-[#fed7aa]/50 blur-3xl motion-safe:animate-blob-drift-slow dark:bg-[#f59e0b]/15" />
          <div className="absolute inset-0 bg-dot-grid mask-[radial-gradient(ellipse_at_10%_90%,black_5%,transparent_55%)] text-accent-900/[0.08] dark:text-white/[0.08]" />
          <div className="absolute inset-0 bg-noise opacity-[0.2] mix-blend-soft-light" />
        </div>

        <Heading
          id="ads-steps-title"
          eyebrow={copy.steps.eyebrow}
          title={copy.steps.title}
          accent={copy.steps.accent}
          subtitle={copy.steps.subtitle}
          icon={Workflow}
        />

        <div className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)] lg:gap-12">
          <Reveal className="lg:sticky lg:top-28 lg:self-start">
            <div className="overflow-hidden rounded-3xl shadow-[0_24px_50px_-28px_rgb(15_23_42/0.6)] ring-1 ring-black/5 dark:ring-white/10">
              <Image
                src="/images/features/ads-setup.webp"
                alt={copy.steps.photo.alt}
                width={1448}
                height={1086}
                sizes="(min-width: 1024px) 380px, 100vw"
                className="h-56 w-full object-cover sm:h-72 lg:h-80"
              />
            </div>
            <p className="mt-4 text-[14.5px] leading-6 text-text-secondary">
              {copy.steps.photo.caption}
            </p>
          </Reveal>

          <Reveal group step={0.08} role="list" className="flex flex-col gap-3">
            {copy.steps.items.map((item, index) => (
              <Reveal
                key={item.title}
                role="listitem"
                className="flex gap-4 rounded-2xl border border-white/80 bg-white/75 p-5 shadow-[0_10px_30px_-24px_rgb(15_23_42/0.5)] backdrop-blur-md dark:border-white/10 dark:bg-white/5"
              >
                <span
                  aria-hidden="true"
                  className="grid size-9 shrink-0 place-items-center rounded-xl bg-linear-to-br from-accent-500 to-violet-500 font-display text-[13px] font-extrabold text-white shadow-sm"
                >
                  {String(index + 1).padStart(2, "0")}
                </span>
                <div className="min-w-0">
                  <h3 className="font-display text-[17px] leading-6 font-bold text-foreground">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-[14.5px] leading-6 text-text-secondary">{item.text}</p>
                </div>
              </Reveal>
            ))}
          </Reveal>
        </div>

        <Reveal className="mt-8 flex justify-center">
          <p className="inline-flex max-w-2xl items-start gap-3 rounded-2xl border border-info-border bg-info-soft px-4 py-3 text-[14px] leading-6 text-info-soft-foreground">
            <ShieldCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            {copy.steps.note}
          </p>
        </Reveal>
      </div>
    </section>
  );
}

/** The two photos that follow the steps: the monthly read, and the walk-in it is for. */
const PRACTICE_PHOTOS = [
  "/images/features/ads-review.webp",
  "/images/features/ads-walkin.webp",
] as const;

/** Two photographs of the months after launch, so the page is not all diagrams. */
export function PracticeSection() {
  return (
    <section
      aria-labelledby="ads-practice-title"
      className="mx-auto max-w-400 px-4 pt-24 lg:w-[92%] lg:px-0 lg:pt-32"
    >
      <Heading
        id="ads-practice-title"
        eyebrow={copy.practice.eyebrow}
        title={copy.practice.title}
        accent={copy.practice.accent}
        subtitle={copy.practice.subtitle}
        icon={LineChart}
      />
      <Reveal group step={0.12} role="list" className="mt-10 grid gap-6 md:grid-cols-2">
        {copy.practice.items.map((item, index) => (
          <Reveal
            key={item.title}
            role="listitem"
            className="group overflow-hidden rounded-3xl border border-border bg-card shadow-[0_18px_40px_-28px_rgb(15_23_42/0.4)]"
          >
            <div className="overflow-hidden">
              <Image
                src={PRACTICE_PHOTOS[index] ?? PRACTICE_PHOTOS[0]}
                alt={item.alt}
                width={1448}
                height={1086}
                sizes="(min-width: 768px) 46vw, 100vw"
                className="h-56 w-full object-cover transition-transform duration-500 ease-expo group-hover:scale-[1.03] sm:h-72 lg:h-80"
              />
            </div>
            <div className="p-6 sm:p-7">
              <h3 className="font-display text-[20px] leading-7 font-extrabold tracking-tight text-foreground">
                {item.title}
              </h3>
              <p className="mt-2 text-[15px] leading-7 text-text-secondary">{item.text}</p>
            </div>
          </Reveal>
        ))}
      </Reveal>
    </section>
  );
}

/** Number badge colours, cycled per question. */
const FAQ_BADGES = [
  "from-[#818cf8] to-[#6366f1]",
  "from-[#34d399] to-[#119c66]",
  "from-[#fb923c] to-[#e8603f]",
  "from-[#60a5fa] to-[#2b7de9]",
  "from-[#a78bfa] to-[#7c3aed]",
  "from-[#f472b6] to-[#d63a74]",
] as const;

/** Six questions as native `<details>`: no client JavaScript, keyboard and screen-reader friendly. */
export function AdsFaqSection() {
  return (
    <section
      aria-labelledby="ads-faq-title"
      className="mx-auto max-w-400 px-4 pt-24 lg:w-[92%] lg:px-0 lg:pt-32"
    >
      <Heading
        id="ads-faq-title"
        eyebrow={copy.faq.eyebrow}
        title={copy.faq.title}
        accent={copy.faq.accent}
        subtitle={copy.faq.subtitle}
        icon={LineChart}
      />
      <Reveal group step={0.05} className="mx-auto mt-10 flex max-w-3xl flex-col gap-3">
        {copy.faq.items.map((item, index) => (
          <Reveal key={item.q}>
            <details className="group rounded-2xl border border-border bg-card shadow-[0_10px_30px_-24px_rgb(15_23_42/0.5)] transition-[background-color,box-shadow,border-color] duration-200 open:border-accent-200 open:shadow-[0_20px_40px_-24px_rgb(99_102_241/0.45)] hover:border-accent-200 dark:open:border-white/20">
              <summary className="flex cursor-pointer list-none items-center gap-4 rounded-2xl px-5 py-4 text-[16px] leading-6 font-semibold text-foreground focus-visible:ring-2 focus-visible:ring-accent-600 focus-visible:outline-none [&::-webkit-details-marker]:hidden">
                <span
                  aria-hidden="true"
                  className={cn(
                    "grid size-8 shrink-0 place-items-center rounded-xl bg-linear-to-br text-[12px] font-bold text-white shadow-sm",
                    FAQ_BADGES[index % FAQ_BADGES.length] ?? FAQ_BADGES[0],
                  )}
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
    </section>
  );
}

/** FAQPage structured data for this page's questions. */
export function adsFaqJsonLd() {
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
