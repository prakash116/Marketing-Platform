import {
  ArrowRight,
  BadgeCheck,
  Building2,
  Check,
  Compass,
  Eye,
  Globe2,
  Heart,
  Languages,
  MapPin,
  Megaphone,
  MessageCircle,
  Search,
  Send,
  Tag,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { AccentTitle } from "@/components/landing/accent-title";
import { Reveal } from "@/components/motion/reveal";
import { cn } from "@/lib/utils";

import { aboutCopy as copy } from "./copy";

import type { Route } from "next";

const SHIFT_ICONS: Record<string, LucideIcon> = { find: Search, price: Tag, deliver: Send };
const VALUE_ICONS: Record<string, LucideIcon> = {
  local: MapPin,
  fair: Heart,
  clear: Eye,
  proof: BadgeCheck,
};
const AUDIENCE_ICONS: Record<string, LucideIcon> = {
  business: Building2,
  creator: UserRound,
  agency: Megaphone,
};
const FACT_ICONS: Record<string, LucideIcon> = {
  made: Globe2,
  lang: Languages,
  support: MessageCircle,
};
const TONES = [
  "from-accent-500 to-violet-500",
  "from-pink-500 to-coral-500",
  "from-emerald-400 to-teal-500",
  "from-amber-400 to-orange-500",
];

/** Eyebrow + accented heading, shared by every light section on the page. */
function Heading({
  id,
  eyebrow,
  title,
  accent,
  icon: Icon,
  center,
}: {
  id: string;
  eyebrow: string;
  title: string;
  accent: string;
  icon: LucideIcon;
  center?: boolean;
}) {
  return (
    <Reveal className={cn("max-w-2xl", center && "mx-auto text-center")}>
      <p
        className={cn(
          "inline-flex items-center gap-2 rounded-pill border border-border bg-card px-3 py-1 text-[12px] font-bold tracking-wider text-accent-700 uppercase dark:text-accent-300",
        )}
      >
        <Icon aria-hidden="true" className="size-3.5" />
        {eyebrow}
      </p>
      <h2
        id={id}
        className="mt-4 font-display text-[32px] leading-10 font-extrabold tracking-[-0.02em] text-balance text-foreground sm:text-[44px] sm:leading-[52px]"
      >
        <AccentTitle text={title} accent={accent} />
      </h2>
    </Reveal>
  );
}

/** Why: two paragraphs on the left, three before/after shifts on the right. */
export function WhySection() {
  return (
    <section
      aria-labelledby="about-why-title"
      className="mx-auto max-w-400 px-4 pt-20 lg:w-[92%] lg:px-0 lg:pt-28"
    >
      <div className="grid gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:items-start lg:gap-16">
        <div>
          <Heading
            id="about-why-title"
            eyebrow={copy.why.eyebrow}
            title={copy.why.title}
            accent={copy.why.accent}
            icon={Compass}
          />
          <Reveal delay={0.1} className="mt-6 space-y-4 text-[16px] leading-7 text-text-secondary">
            {copy.why.body.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </Reveal>
          <Reveal delay={0.15} className="mt-8">
            <figure>
              <div className="overflow-hidden rounded-3xl shadow-[0_24px_50px_-28px_rgb(15_23_42/0.6)] ring-1 ring-black/5 dark:ring-white/10">
                <Image
                  src="/images/about/street.webp"
                  alt={copy.why.photo.alt}
                  width={1536}
                  height={1024}
                  sizes="(min-width: 1024px) 42vw, 100vw"
                  className="aspect-3/2 w-full object-cover"
                />
              </div>
              <figcaption className="mt-3 text-[13.5px] leading-6 text-text-secondary">
                {copy.why.photo.caption}
              </figcaption>
            </figure>
          </Reveal>
        </div>
        <Reveal group step={0.1} role="list" className="flex flex-col gap-4">
          {copy.why.shifts.map((shift, index) => {
            const Icon = SHIFT_ICONS[shift.key] ?? Search;
            return (
              <Reveal
                key={shift.key}
                role="listitem"
                className="group/shift relative overflow-hidden rounded-3xl border border-border bg-card p-5 shadow-[0_18px_40px_-28px_rgb(15_23_42/0.4)] transition-[transform,box-shadow] duration-300 ease-expo hover:-translate-y-0.5 hover:shadow-[0_28px_50px_-28px_rgb(99_102_241/0.45)] sm:p-6"
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute inset-y-5 left-0 w-1 rounded-r-full bg-linear-to-b",
                    TONES[index % TONES.length],
                  )}
                />
                <div className="flex gap-4 pl-2">
                  <span
                    className={cn(
                      "flex size-11 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br text-white shadow-md",
                      TONES[index % TONES.length],
                    )}
                  >
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <dl className="grid flex-1 gap-3 sm:grid-cols-2">
                    <div>
                      <dt className="text-[11px] font-bold tracking-[0.14em] text-text-secondary/80 uppercase">
                        {copy.why.beforeLabel}
                      </dt>
                      <dd className="mt-1 text-[15px] leading-6 text-text-secondary line-through decoration-coral-500/60 decoration-2">
                        {shift.before}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[11px] font-bold tracking-[0.14em] text-accent-700 uppercase dark:text-accent-300">
                        {copy.why.afterLabel}
                      </dt>
                      <dd className="mt-1 text-[15px] leading-6 font-semibold text-foreground">
                        {shift.after}
                      </dd>
                    </div>
                  </dl>
                </div>
              </Reveal>
            );
          })}
        </Reveal>
      </div>
    </section>
  );
}

/** Values: four cards with a gradient icon and a hover lift, over a soft dot-grid wash. */
export function ValuesSection() {
  return (
    <section
      aria-labelledby="about-values-title"
      className="mx-auto max-w-400 px-4 pt-20 lg:w-[92%] lg:px-0 lg:pt-28"
    >
      <div className="relative isolate overflow-hidden rounded-3xl border border-border bg-background px-6 py-12 sm:px-10 lg:px-16 lg:py-16">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute inset-0 bg-dot-grid mask-[radial-gradient(ellipse_at_top_right,black,transparent_60%)] text-accent-500/20" />
          <div className="absolute -top-32 -right-24 size-[380px] rounded-full bg-accent-500/15 blur-3xl" />
          <div className="absolute -bottom-32 -left-24 size-[360px] rounded-full bg-coral-500/15 blur-3xl" />
        </div>
        <Heading
          id="about-values-title"
          eyebrow={copy.values.eyebrow}
          title={copy.values.title}
          accent={copy.values.accent}
          icon={Heart}
          center
        />
        <Reveal
          group
          step={0.08}
          role="list"
          className="mt-10 grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
        >
          {copy.values.items.map((value, index) => {
            const Icon = VALUE_ICONS[value.key] ?? Heart;
            return (
              <Reveal
                key={value.key}
                role="listitem"
                className="group/value relative overflow-hidden rounded-3xl border border-border bg-card p-6 shadow-[0_18px_40px_-28px_rgb(15_23_42/0.4)] transition-[transform,box-shadow] duration-300 ease-expo hover:-translate-y-1 hover:shadow-[0_28px_50px_-28px_rgb(99_102_241/0.5)]"
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute inset-x-0 top-0 h-1 bg-linear-to-r opacity-0 transition-opacity duration-300 group-hover/value:opacity-100",
                    TONES[index % TONES.length],
                  )}
                />
                <span
                  className={cn(
                    "flex size-12 items-center justify-center rounded-2xl bg-linear-to-br text-white shadow-md transition-transform duration-300 ease-expo group-hover/value:scale-105 group-hover/value:-rotate-6",
                    TONES[index % TONES.length],
                  )}
                >
                  <Icon className="size-6" aria-hidden="true" />
                </span>
                <h3 className="mt-5 font-display text-[20px] leading-7 font-extrabold tracking-tight text-foreground">
                  {value.title}
                </h3>
                <p className="mt-2 text-[15px] leading-6 text-text-secondary">{value.body}</p>
              </Reveal>
            );
          })}
        </Reveal>
      </div>
    </section>
  );
}

/** Audiences: three columns, each with a toned header, three points and a CTA. */
export function AudiencesSection() {
  return (
    <section
      aria-labelledby="about-audiences-title"
      className="mx-auto max-w-400 px-4 pt-20 lg:w-[92%] lg:px-0 lg:pt-28"
    >
      <Heading
        id="about-audiences-title"
        eyebrow={copy.audiences.eyebrow}
        title={copy.audiences.title}
        accent={copy.audiences.accent}
        icon={Compass}
        center
      />
      <Reveal group step={0.1} role="list" className="mt-10 grid gap-5 lg:grid-cols-3">
        {copy.audiences.items.map((audience, index) => {
          const Icon = AUDIENCE_ICONS[audience.key] ?? Building2;
          return (
            <Reveal
              key={audience.key}
              role="listitem"
              className="flex flex-col overflow-hidden rounded-3xl border border-border bg-card shadow-[0_18px_40px_-28px_rgb(15_23_42/0.4)]"
            >
              <div
                className={cn(
                  "relative isolate overflow-hidden bg-linear-to-br px-6 pt-6 pb-7 text-white",
                  TONES[index % TONES.length],
                )}
              >
                <div
                  aria-hidden="true"
                  className="absolute inset-0 -z-10 bg-dot-grid mask-[radial-gradient(ellipse_at_bottom_right,black,transparent_70%)] text-white/30"
                />
                <span className="flex size-11 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-sm">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <h3 className="mt-4 font-display text-[24px] leading-8 font-extrabold tracking-tight">
                  {audience.title}
                </h3>
                <p className="mt-1 text-[14px] leading-6 text-white/85">{audience.tagline}</p>
              </div>
              <div className="flex flex-1 flex-col p-6">
                <ul className="flex flex-col gap-3">
                  {audience.points.map((point) => (
                    <li
                      key={point}
                      className="flex items-start gap-3 text-[15px] leading-6 text-text-secondary"
                    >
                      <span
                        className={cn(
                          "mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-linear-to-br text-white shadow-sm",
                          TONES[index % TONES.length],
                        )}
                      >
                        <Check className="size-3" aria-hidden="true" />
                      </span>
                      {point}
                    </li>
                  ))}
                </ul>
                <Link
                  href={audience.href as Route}
                  className="group/cta mt-6 inline-flex h-11 items-center justify-center gap-1.5 rounded-pill border border-border px-5 text-[14px] font-semibold text-foreground transition-colors hover:border-accent-500 hover:text-accent-700 focus-visible:ring-2 focus-visible:ring-accent-600 focus-visible:outline-none dark:hover:text-accent-300"
                >
                  {audience.cta}
                  <ArrowRight
                    className="size-4 transition-transform group-hover/cta:translate-x-0.5"
                    aria-hidden="true"
                  />
                </Link>
              </div>
            </Reveal>
          );
        })}
      </Reveal>
    </section>
  );
}

/** Principles: a dark textured band with the team note and three facts. */
export function PrinciplesSection() {
  return (
    <section aria-labelledby="about-principles-title" className="px-4 pt-20 lg:px-0 lg:pt-28">
      <Reveal
        variant="scale"
        className="relative isolate mx-auto max-w-400 overflow-hidden rounded-3xl px-6 py-12 text-white ring-1 ring-white/10 sm:px-10 lg:w-[92%] lg:px-16 lg:py-16"
      >
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute inset-0 bg-linear-to-br from-[#0f0c29] via-[#1e1b4b] to-[#3b1d3a]" />
          <div className="absolute -top-40 -right-20 size-[480px] rounded-full bg-accent-600/35 blur-3xl motion-safe:animate-blob-drift-slow" />
          <div className="absolute -bottom-40 -left-24 size-[420px] rounded-full bg-coral-500/25 blur-3xl motion-safe:animate-blob-drift" />
          <div className="absolute inset-0 bg-[linear-gradient(to_right,rgb(255_255_255/0.05)_1px,transparent_1px),linear-gradient(to_bottom,rgb(255_255_255/0.05)_1px,transparent_1px)] mask-[radial-gradient(ellipse_at_30%_40%,black,transparent_70%)] bg-[size:56px_56px]" />
          <div className="absolute inset-0 bg-noise opacity-[0.25] mix-blend-soft-light" />
          <div className="absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-white/30 to-transparent" />
        </div>
        <div className="grid gap-10 lg:grid-cols-2 lg:items-center lg:gap-16">
          <div>
            <p className="inline-flex items-center gap-2 rounded-pill border border-white/15 bg-white/10 px-3 py-1 text-[12px] font-bold tracking-wider text-white/85 uppercase backdrop-blur-sm">
              <Compass aria-hidden="true" className="size-3.5 text-[#fdba74]" />
              {copy.principles.eyebrow}
            </p>
            <h2
              id="about-principles-title"
              className="mt-4 font-display text-[32px] leading-10 font-extrabold tracking-[-0.02em] text-balance sm:text-[44px] sm:leading-[52px]"
            >
              <AccentTitle
                text={copy.principles.title}
                accent={copy.principles.accent}
                tone="light"
              />
            </h2>
            <p className="mt-4 max-w-lg text-[16px] leading-7 text-white/75">
              {copy.principles.body}
            </p>
          </div>
          <figure>
            <div className="overflow-hidden rounded-3xl shadow-[0_30px_60px_-30px_rgb(0_0_0/0.8)] ring-1 ring-white/15">
              <Image
                src="/images/about/team.webp"
                alt={copy.principles.photo.alt}
                width={1536}
                height={1024}
                sizes="(min-width: 1024px) 42vw, 100vw"
                className="aspect-3/2 w-full object-cover"
              />
            </div>
            <figcaption className="mt-3 text-[13.5px] leading-6 text-white/70">
              {copy.principles.photo.caption}
            </figcaption>
          </figure>
        </div>
        <ul className="mt-10 grid gap-4 sm:grid-cols-3">
          {copy.principles.facts.map((fact, index) => {
            const Icon = FACT_ICONS[fact.key] ?? Globe2;
            return (
              <li
                key={fact.key}
                className="flex items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.06] px-4 py-3.5 backdrop-blur-md"
              >
                <span
                  className={cn(
                    "flex size-10 shrink-0 items-center justify-center rounded-xl bg-linear-to-br text-white shadow-md",
                    TONES[index % TONES.length],
                  )}
                >
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <div>
                  <span className="block text-[11px] font-bold tracking-[0.14em] text-white/55 uppercase">
                    {fact.label}
                  </span>
                  <span className="mt-0.5 block text-[16px] font-semibold">{fact.value}</span>
                </div>
              </li>
            );
          })}
        </ul>
      </Reveal>
    </section>
  );
}
