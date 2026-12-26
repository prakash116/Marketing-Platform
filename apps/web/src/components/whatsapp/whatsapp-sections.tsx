import { BadgeCheck, Check, Clock, MessageSquare, Plus, ShieldCheck, Unlock } from "lucide-react";
import Image from "next/image";

import { AccentTitle } from "@/components/landing/accent-title";
import { Reveal } from "@/components/motion/reveal";

import { whatsappCopy as copy } from "./copy";
import { ExchangeCard } from "./exchange-card";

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
      <p className="inline-flex items-center gap-2 rounded-pill border border-emerald-600/20 bg-emerald-50 px-3 py-1 text-[12px] font-bold tracking-wider text-emerald-800 uppercase dark:border-emerald-400/20 dark:bg-emerald-400/10 dark:text-emerald-300">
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

const OWNERSHIP_ICONS: readonly LucideIcon[] = [BadgeCheck, MessageSquare, Unlock];

/** Ownership as a compact strip: three facts, not three more full-height cards. */
export function OwnershipSection() {
  return (
    <section
      aria-labelledby="whatsapp-ownership-title"
      className="mx-auto max-w-400 px-4 pt-20 lg:w-[92%] lg:px-0 lg:pt-28"
    >
      <Reveal className="overflow-hidden rounded-3xl border border-border bg-card">
        <div className="bg-surface-muted border-b border-border px-6 py-5 sm:px-8">
          <h2
            id="whatsapp-ownership-title"
            className="font-display text-[24px] leading-8 font-extrabold tracking-tight text-foreground sm:text-[28px]"
          >
            <AccentTitle text={copy.ownership.title} accent={copy.ownership.accent} />
          </h2>
          <p className="mt-2 max-w-2xl text-[15px] leading-7 text-text-secondary">
            {copy.ownership.subtitle}
          </p>
        </div>
        <Reveal group step={0.08} role="list" className="grid sm:grid-cols-3">
          {copy.ownership.items.map((item, index) => {
            const Icon = OWNERSHIP_ICONS[index] ?? BadgeCheck;
            return (
              <Reveal
                key={item.title}
                role="listitem"
                className="border-border p-6 not-last:border-b sm:not-last:border-r sm:not-last:border-b-0"
              >
                <span className="flex size-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <h3 className="mt-4 font-display text-[17px] leading-6 font-bold text-foreground">
                  {item.title}
                </h3>
                <p className="mt-2 text-[14.5px] leading-6 text-text-secondary">{item.text}</p>
              </Reveal>
            );
          })}
        </Reveal>
      </Reveal>
    </section>
  );
}

/** The six automations, each as the conversation it actually produces. */
export function AutomateSection() {
  return (
    <section
      aria-labelledby="whatsapp-automate-title"
      className="relative isolate overflow-hidden py-20 lg:py-28"
    >
      <div aria-hidden="true" className="bg-surface-muted/70 absolute inset-0 -z-10" />
      <div className="mx-auto max-w-400 px-4 lg:w-[92%] lg:px-0">
        <Heading
          id="whatsapp-automate-title"
          eyebrow={copy.automate.eyebrow}
          title={copy.automate.title}
          accent={copy.automate.accent}
          subtitle={copy.automate.subtitle}
          icon={MessageSquare}
        />
        <Reveal
          group
          step={0.07}
          role="list"
          className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
        >
          {copy.automate.items.map((item) => (
            <Reveal key={item.title} role="listitem" className="h-full">
              <ExchangeCard item={item} />
            </Reveal>
          ))}
        </Reveal>
      </div>
    </section>
  );
}

/** The four steps as a rail under a wide photo of the people doing them. */
export function StepsSection() {
  return (
    <section
      aria-labelledby="whatsapp-steps-title"
      className="mx-auto max-w-400 px-4 pt-20 lg:w-[92%] lg:px-0 lg:pt-28"
    >
      <Heading
        id="whatsapp-steps-title"
        eyebrow={copy.steps.eyebrow}
        title={copy.steps.title}
        accent={copy.steps.accent}
        subtitle={copy.steps.subtitle}
        icon={Clock}
      />

      <Reveal className="mt-10 overflow-hidden rounded-3xl ring-1 ring-black/5 dark:ring-white/10">
        <Image
          src="/images/features/whatsapp-counter.webp"
          alt={copy.steps.photo.alt}
          width={1448}
          height={1086}
          sizes="(min-width: 1024px) 92vw, 100vw"
          // The wide band would otherwise cut her off at the chin: hold the crop
          // high enough to keep her face and the phone in her hands together.
          className="h-52 w-full object-cover object-[50%_28%] sm:h-72 lg:h-[25rem]"
        />
      </Reveal>
      <Reveal>
        <p className="mt-3 text-[14px] leading-6 text-text-secondary">{copy.steps.photo.caption}</p>
      </Reveal>

      <Reveal group step={0.08} role="list" className="mt-8 grid gap-5 md:grid-cols-4">
        {copy.steps.items.map((item, index) => (
          <Reveal
            key={item.title}
            role="listitem"
            className="border-t-2 border-emerald-500/40 pt-4"
          >
            <span
              aria-hidden="true"
              className="font-display text-[12px] font-extrabold tracking-[0.12em] text-emerald-700 tabular-nums dark:text-emerald-400"
            >
              {String(index + 1).padStart(2, "0")}
            </span>
            <h3 className="mt-1.5 font-display text-[17px] leading-6 font-bold text-foreground">
              {item.title}
            </h3>
            <p className="mt-1.5 text-[14.5px] leading-6 text-text-secondary">{item.text}</p>
          </Reveal>
        ))}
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

/** Six questions as native `<details>`, in two columns. */
export function WhatsappFaqSection() {
  return (
    <section
      aria-labelledby="whatsapp-faq-title"
      className="mx-auto max-w-400 px-4 pt-20 lg:w-[92%] lg:px-0 lg:pt-28"
    >
      <Heading
        id="whatsapp-faq-title"
        eyebrow={copy.faq.eyebrow}
        title={copy.faq.title}
        accent={copy.faq.accent}
        subtitle={copy.faq.subtitle}
        icon={Check}
      />
      <Reveal group step={0.05} className="mt-10 grid gap-3 md:grid-cols-2 md:items-start">
        {copy.faq.items.map((item) => (
          <Reveal key={item.q}>
            <details className="group rounded-2xl border border-border bg-card transition-colors duration-200 open:border-emerald-600/30 hover:border-emerald-600/30">
              <summary className="flex cursor-pointer list-none items-start gap-3 rounded-2xl px-5 py-4 text-[15.5px] leading-6 font-semibold text-foreground focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:outline-none [&::-webkit-details-marker]:hidden">
                <span className="flex-1">{item.q}</span>
                <span
                  aria-hidden="true"
                  className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-emerald-50 text-emerald-700 transition-transform duration-250 ease-expo group-open:rotate-45 dark:bg-emerald-400/10 dark:text-emerald-300"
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
export function whatsappFaqJsonLd() {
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
