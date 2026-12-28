import { Check, Clock, MessageCircle, PhoneCall } from "lucide-react";
import Image from "next/image";

import { AccentTitle } from "@/components/landing/accent-title";
import { Reveal } from "@/components/motion/reveal";
import { env } from "@/config/env";

import { demoCopy as copy } from "./copy";
import { DemoForm } from "./demo-form";

/** `https://wa.me/<number>?text=` for the demo message, or null when no number is configured. */
export function demoWhatsappHref(number = env.NEXT_PUBLIC_WHATSAPP_NUMBER): string | null {
  if (!number) return null;
  return `https://wa.me/${number}?${new URLSearchParams({ text: copy.whatsappMessage })}`;
}

/**
 * /demo is one screen, not a scroll: the promise and the agenda on the left,
 * the form on a raised card on the right, on a soft green-to-white field. The
 * agenda is a clock face of three segments because the whole pitch is "twenty
 * minutes".
 */
export function DemoPage() {
  const whatsapp = demoWhatsappHref();
  return (
    <section className="relative isolate overflow-hidden px-4 pt-10 pb-16 lg:px-0 lg:pt-16 lg:pb-24">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute inset-0 bg-linear-to-br from-emerald-50 via-background to-background dark:from-emerald-400/[0.07] dark:via-background dark:to-background" />
        <div className="absolute -top-32 -left-24 size-[28rem] rounded-full bg-emerald-200/40 blur-3xl dark:bg-emerald-500/10" />
        <div className="absolute inset-0 bg-dot-grid mask-[radial-gradient(ellipse_at_0%_0%,black_10%,transparent_55%)] text-emerald-900/[0.08] dark:text-white/[0.06]" />
      </div>

      <div className="mx-auto grid max-w-400 gap-12 lg:w-[92%] lg:grid-cols-[minmax(0,1fr)_minmax(0,34rem)] lg:items-start lg:gap-16">
        <div className="max-w-2xl">
          <span className="inline-flex h-8 items-center gap-2 rounded-pill border border-emerald-700/20 bg-emerald-50 px-3.5 text-[11px] font-bold tracking-[0.14em] text-emerald-900 uppercase dark:border-emerald-400/20 dark:bg-emerald-400/10 dark:text-emerald-200">
            <PhoneCall className="size-3.5" aria-hidden="true" />
            {copy.hero.eyebrow}
          </span>
          <h1 className="mt-5 font-display text-[38px] leading-[1.05] font-extrabold tracking-[-0.03em] text-balance text-foreground sm:text-[52px] lg:text-[58px]">
            <AccentTitle text={copy.hero.title} accent={copy.hero.accent} />
          </h1>
          <p className="mt-6 max-w-xl text-[16px] leading-7 text-text-secondary sm:text-[17px] sm:leading-8">
            {copy.hero.intro}
          </p>
          <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2">
            {copy.hero.assurances.map((item) => (
              <li
                key={item}
                className="inline-flex items-center gap-2 text-[13.5px] font-medium text-text-secondary"
              >
                <Check
                  className="size-4 text-emerald-700 dark:text-emerald-300"
                  aria-hidden="true"
                />
                {item}
              </li>
            ))}
          </ul>
          {whatsapp ? (
            <a
              href={whatsapp}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 inline-flex h-11 items-center gap-2 rounded-pill border border-border bg-card px-5 text-[14px] font-semibold text-foreground transition-colors hover:bg-muted"
            >
              <MessageCircle className="size-4 text-emerald-600" aria-hidden="true" />
              {copy.hero.waLabel}
            </a>
          ) : null}

          <Reveal className="mt-10 max-w-xl">
            <figure>
              <div className="overflow-hidden rounded-3xl ring-1 ring-black/5 dark:ring-white/10">
                <Image
                  src="/images/demo/call.webp"
                  alt={copy.photo.alt}
                  width={1536}
                  height={1024}
                  sizes="(min-width: 1024px) 40vw, 100vw"
                  className="aspect-3/2 w-full object-cover"
                />
              </div>
              <figcaption className="mt-3 text-[13.5px] leading-6 text-text-secondary">
                {copy.photo.caption}
              </figcaption>
            </figure>
          </Reveal>

          <Agenda />
        </div>

        <Reveal
          variant="scale"
          className="rounded-3xl border border-border bg-card p-6 shadow-[0_30px_60px_-30px_rgb(15_23_42/0.35)] sm:p-8 lg:sticky lg:top-24"
        >
          <DemoForm />
        </Reveal>
      </div>
    </section>
  );
}

/** The twenty minutes as a dial: three arcs, three rows. */
function Agenda() {
  const a = copy.agenda;
  return (
    <div className="mt-14" aria-labelledby="demo-agenda-title">
      <Reveal>
        <p className="inline-flex items-center gap-2 text-[12px] font-bold tracking-wider text-emerald-800 uppercase dark:text-emerald-300">
          <Clock className="size-3.5" aria-hidden="true" />
          {a.eyebrow}
        </p>
        <h2
          id="demo-agenda-title"
          className="mt-3 font-display text-[28px] leading-9 font-extrabold tracking-[-0.02em] text-foreground"
        >
          <AccentTitle text={a.title} accent={a.accent} />
        </h2>
      </Reveal>
      <Reveal
        group
        step={0.08}
        className="mt-6 grid gap-6 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-start"
      >
        <Reveal className="mx-auto sm:mx-0">
          <Dial />
        </Reveal>
        <ol className="flex flex-col divide-y divide-border">
          {a.steps.map((step, i) => (
            <Reveal
              key={step.title}
              role="listitem"
              className="flex gap-4 py-4 first:pt-0 last:pb-0"
            >
              <span
                className={`mt-1 h-fit shrink-0 rounded-md px-2 py-0.5 font-mono text-[12px] font-semibold ${DIAL_TONES[i]?.chip}`}
              >
                {step.minutes}
              </span>
              <div>
                <p className="text-[16px] font-bold text-foreground">{step.title}</p>
                <p className="mt-1 text-[14.5px] leading-6 text-text-secondary">{step.body}</p>
              </div>
            </Reveal>
          ))}
        </ol>
      </Reveal>
      <p className="mt-6 text-[14px] leading-6 text-text-secondary italic">{a.note}</p>
    </div>
  );
}

const DIAL_TONES = [
  {
    chip: "bg-emerald-100 text-emerald-900 dark:bg-emerald-400/15 dark:text-emerald-200",
    stroke: "stroke-emerald-500",
  },
  {
    chip: "bg-teal-100 text-teal-900 dark:bg-teal-400/15 dark:text-teal-200",
    stroke: "stroke-teal-500",
  },
  {
    chip: "bg-lime-100 text-lime-900 dark:bg-lime-400/15 dark:text-lime-200",
    stroke: "stroke-lime-500",
  },
] as const;

/** A 20-minute dial drawn in SVG: 5, 10 and 5 minute arcs. Decorative; the list beside it carries the words. */
function Dial() {
  const r = 44;
  const c = 2 * Math.PI * r;
  const segments = [5 / 20, 10 / 20, 5 / 20];
  let offset = 0;
  return (
    <svg viewBox="0 0 120 120" className="size-36" aria-hidden="true">
      <circle cx="60" cy="60" r={r} fill="none" className="stroke-border" strokeWidth="10" />
      {segments.map((fraction, i) => {
        const dash = `${fraction * c - 3} ${c}`;
        const el = (
          <circle
            key={i}
            cx="60"
            cy="60"
            r={r}
            fill="none"
            strokeWidth="10"
            strokeLinecap="butt"
            strokeDasharray={dash}
            strokeDashoffset={-offset * c}
            transform="rotate(-90 60 60)"
            className={DIAL_TONES[i]?.stroke}
          />
        );
        offset += fraction;
        return el;
      })}
      <text
        x="60"
        y="56"
        textAnchor="middle"
        className="fill-foreground font-display text-[22px] font-extrabold"
      >
        20
      </text>
      <text
        x="60"
        y="74"
        textAnchor="middle"
        className="fill-muted-foreground text-[9px] font-semibold tracking-wider"
      >
        {copy.agenda.dialUnit}
      </text>
    </svg>
  );
}
