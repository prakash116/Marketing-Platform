import {
  deliverableLabel,
  formatINRCompact,
  type PublicJobCard,
  type PublicJobDetail,
} from "@aurevia/shared";
import { format, formatDistanceToNowStrict } from "date-fns";
import {
  ArrowRight,
  BadgeCheck,
  CalendarCheck,
  CalendarClock,
  ChevronRight,
  FileText,
  Globe2,
  MapPin,
  Sparkles,
  Star,
  Tag,
  Users,
  UsersRound,
  type LucideIcon,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import {
  DELIVERABLE_ICONS,
  DELIVERABLE_TONES,
  PublicJobCardView,
} from "@/components/jobs-board/public-job-card";
import { AccentTitle } from "@/components/landing/accent-title";
import { env } from "@/config/env";
import { cn } from "@/lib/utils";

import { jobPageCopy as copy } from "./copy";

import type { Route } from "next";
import type { ReactNode } from "react";

const unoptimized = env.NEXT_PUBLIC_APP_ENV === "development";

const LOGO_WASHES = [
  "from-[#6366f1] to-[#a855f7]",
  "from-[#f97316] to-[#ec4899]",
  "from-[#0ea5e9] to-[#6366f1]",
  "from-[#10b981] to-[#06b6d4]",
  "from-[#f59e0b] to-[#f43f5e]",
];
function hash(text: string) {
  let value = 0;
  for (const char of text) value = (value * 31 + char.charCodeAt(0)) >>> 0;
  return value;
}
const washFor = (name: string) => LOGO_WASHES[hash(name) % LOGO_WASHES.length];

/** Section title with the gradient bar used across the public pages. */
function Section({
  id,
  title,
  icon: Icon,
  children,
}: {
  id: string;
  title: string;
  icon: LucideIcon;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className="h-6 w-1 rounded-full bg-linear-to-b from-accent-500 to-coral-500"
        />
        <h2
          id={id}
          className="flex items-center gap-2 font-display text-[20px] leading-7 font-extrabold tracking-tight text-foreground"
        >
          <Icon className="size-4.5 text-accent-500" aria-hidden="true" />
          {title}
        </h2>
      </div>
      {children}
    </section>
  );
}

const CHIP_TONES = [
  "border-accent-200 bg-accent-50 text-accent-700 dark:border-accent-500/30 dark:bg-accent-500/15 dark:text-accent-200",
  "border-pink-200 bg-pink-50 text-pink-700 dark:border-pink-500/30 dark:bg-pink-500/15 dark:text-pink-200",
  "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-200",
  "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-200",
];

function Chips({ items }: { items: string[] }) {
  return (
    <ul className="flex flex-wrap gap-2">
      {items.map((item, index) => (
        <li
          key={item}
          className={cn(
            "rounded-pill border px-3.5 py-1.5 text-[13px] font-semibold",
            CHIP_TONES[index % CHIP_TONES.length],
          )}
        >
          {item}
        </li>
      ))}
    </ul>
  );
}

/**
 * Dark textured band at the top of the job page: breadcrumb, eyebrow, title, who is hiring
 * and the four key facts as glass tiles. Server-rendered.
 */
export function JobHeader({ job }: { job: PublicJobDetail }) {
  const b = job.business;
  return (
    <header className="relative isolate overflow-hidden rounded-3xl text-white">
      <Backdrop />
      <div className="relative px-5 pt-6 pb-8 sm:px-8 sm:pt-7 sm:pb-10 lg:px-12 lg:pb-14">
        <nav aria-label={copy.breadcrumbLabel}>
          <ol className="flex items-center gap-1 text-[13px] text-white/65">
            <li>
              <Link href="/jobs" className="rounded hover:text-white hover:underline">
                {copy.breadcrumbJobs}
              </Link>
            </li>
            <li aria-hidden="true">
              <ChevronRight className="size-3.5" />
            </li>
            <li aria-current="page" className="truncate text-white/85">
              {job.title}
            </li>
          </ol>
        </nav>

        <div className="mt-7 max-w-3xl">
          <span className="inline-flex h-8 items-center gap-2 rounded-pill border border-white/20 bg-white/10 px-3.5 text-[11px] font-bold tracking-[0.14em] uppercase backdrop-blur-sm">
            <Sparkles className="size-3.5 text-[#ffb39c]" aria-hidden="true" />
            {copy.eyebrow}
            {job.categories[0] ? (
              <>
                <span aria-hidden="true" className="h-3 w-px bg-white/30" />
                <span className="tracking-normal normal-case">{job.categories[0]}</span>
              </>
            ) : null}
          </span>
          <h1 className="mt-4 font-display text-[32px] leading-[1.08] font-extrabold tracking-[-0.03em] text-balance sm:text-[44px] lg:text-[52px]">
            {job.title}
          </h1>

          <p className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2 text-[14px] text-white/80">
            <span
              className={cn(
                "relative flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-linear-to-br font-display text-[15px] font-extrabold text-white shadow-md ring-2 ring-white/20",
                washFor(b.name),
              )}
            >
              {b.logoUrl ? (
                <Image
                  src={b.logoUrl}
                  alt=""
                  fill
                  unoptimized={unoptimized}
                  sizes="40px"
                  className="object-cover"
                />
              ) : (
                b.name.slice(0, 1)
              )}
            </span>
            <span className="flex items-center gap-1.5">
              {b.slug ? (
                <Link
                  href={`/b/${b.slug}` as Route}
                  className="text-[15px] font-semibold text-white hover:underline"
                >
                  {b.name}
                </Link>
              ) : (
                <span className="text-[15px] font-semibold text-white">{b.name}</span>
              )}
              {b.isVerified ? (
                <BadgeCheck
                  className="size-4.5 text-sky-300"
                  role="img"
                  aria-label={copy.business.verified}
                />
              ) : null}
            </span>
            <span aria-hidden="true" className="hidden text-white/40 sm:inline">
              ·
            </span>
            <span suppressHydrationWarning>
              {copy.posted(formatDistanceToNowStrict(new Date(job.createdAt), { addSuffix: true }))}
            </span>
          </p>
        </div>

        <dl className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Fact
            icon={job.city ? MapPin : Globe2}
            tone="from-coral-500 to-pink-500"
            label={copy.location}
          >
            {job.city ? `${job.city.name}, ${job.city.state}` : copy.remote}
          </Fact>
          <Fact icon={CalendarClock} tone="from-amber-400 to-orange-500" label={copy.applyBy}>
            {format(new Date(job.applyBy), "d MMM yyyy")}
          </Fact>
          <Fact icon={CalendarCheck} tone="from-emerald-400 to-teal-500" label={copy.deliverBy}>
            {format(new Date(job.deliverBy), "d MMM yyyy")}
          </Fact>
          <Fact icon={Users} tone="from-accent-500 to-violet-500" label={copy.creatorsLabel}>
            {copy.creatorsNeeded(job.creatorsNeeded)}
          </Fact>
        </dl>
      </div>
    </header>
  );
}

function Fact({
  icon: Icon,
  tone,
  label,
  children,
}: {
  icon: LucideIcon;
  tone: string;
  label: string;
  children: ReactNode;
}) {
  // `dl` allows only div/dt/dd children, so the icon lives inside the term.
  return (
    <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur-sm">
      <dt className="flex items-center gap-3 text-[10.5px] font-bold tracking-[0.12em] text-white/60 uppercase">
        <span
          className={cn(
            "flex size-9 shrink-0 items-center justify-center rounded-xl bg-linear-to-br text-white shadow-md",
            tone,
          )}
        >
          <Icon className="size-4" aria-hidden="true" />
        </span>
        {label}
      </dt>
      <dd className="mt-1 pl-12 text-[14px] font-semibold break-words text-white">{children}</dd>
    </div>
  );
}

function Backdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <div className="absolute inset-0 bg-linear-to-br from-[#161436] via-[#2b2a6e] via-55% to-[#6d4bd8]" />
      <div className="absolute -top-32 right-[10%] size-[420px] rounded-full bg-coral-500/30 blur-3xl" />
      <div className="absolute -bottom-40 -left-20 size-[380px] rounded-full bg-sky-500/25 blur-3xl" />
      <div className="absolute inset-0 bg-[repeating-linear-gradient(135deg,rgb(255_255_255/0.045)_0_1px,transparent_1px_14px)] [mask-image:linear-gradient(to_bottom,black,transparent_60%)]" />
      <div className="absolute inset-y-0 left-0 w-2/3 bg-[radial-gradient(rgb(255_255_255/0.35)_1px,transparent_1px)] [mask-image:radial-gradient(ellipse_at_top_left,black,transparent_70%)] bg-size-[22px_22px] opacity-60" />
      <div className="absolute inset-0 bg-noise opacity-[0.18] mix-blend-overlay" />
    </div>
  );
}

/** Deliverables, who they're looking for, categories, the brief and reference files. */
export function JobBody({ job }: { job: PublicJobDetail }) {
  return (
    <div className="flex flex-col gap-10">
      <Section id="job-deliverables" title={copy.sections.deliverables} icon={Sparkles}>
        <ul className="flex flex-wrap gap-2">
          {job.deliverables.map((d) => {
            const Icon = DELIVERABLE_ICONS[d] ?? Sparkles;
            return (
              <li
                key={d}
                className={cn(
                  "inline-flex items-center gap-2 rounded-pill px-3.5 py-2 text-[13.5px] font-semibold",
                  DELIVERABLE_TONES[d] ?? "bg-muted text-text-secondary",
                )}
              >
                <Icon className="size-4" aria-hidden="true" />
                {deliverableLabel(d)}
              </li>
            );
          })}
        </ul>
      </Section>

      <div className="grid gap-10 sm:grid-cols-2">
        <Section id="job-creator-types" title={copy.sections.creatorTypes} icon={UsersRound}>
          {job.creatorTypes.length ? (
            <Chips items={job.creatorTypes} />
          ) : (
            <p className="text-[14px] text-text-secondary">{copy.anyCreator}</p>
          )}
        </Section>
        {job.categories.length ? (
          <Section id="job-categories" title={copy.sections.categories} icon={Tag}>
            <Chips items={job.categories} />
          </Section>
        ) : null}
      </div>

      <Section id="job-brief" title={copy.sections.brief} icon={FileText}>
        <div className="relative overflow-hidden rounded-3xl border border-border bg-card p-6 sm:p-8">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -top-6 right-4 font-serif-accent text-[140px] leading-none text-accent-500/10 italic select-none"
          >
            ”
          </span>
          <p className="relative text-[16px] leading-8 whitespace-pre-line text-text-secondary">
            {job.description}
          </p>
          <p className="relative mt-6 inline-flex items-center gap-2 rounded-pill bg-muted px-3 py-1.5 text-[12.5px] font-medium text-muted-foreground">
            <Sparkles className="size-3.5 text-accent-500" aria-hidden="true" />
            {copy.briefNote}
          </p>
        </div>
      </Section>

      {job.referenceFiles.length ? (
        <Section id="job-references" title={copy.sections.references} icon={Tag}>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {job.referenceFiles.map((file, index) => (
              <li key={file.id}>
                <a
                  href={file.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={copy.openReference(index + 1)}
                  className="group relative block aspect-[4/3] overflow-hidden rounded-2xl border border-border bg-muted shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  <Image
                    src={file.thumbUrl ?? file.url}
                    alt={copy.referenceAlt(index + 1)}
                    fill
                    unoptimized={unoptimized}
                    sizes="(min-width: 640px) 220px, 45vw"
                    className="object-cover transition-transform duration-500 group-hover:scale-[1.05]"
                  />
                </a>
              </li>
            ))}
          </ul>
        </Section>
      ) : null}
    </div>
  );
}

/** Business card: logo, name, verified, city, rating and a link to `/b/[slug]`. */
export function JobBusinessCard({ job }: { job: PublicJobDetail }) {
  const b = job.business;
  const inner = (
    <>
      <span
        className={cn(
          "relative flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-linear-to-br font-display text-[22px] font-extrabold text-white shadow-md",
          washFor(b.name),
        )}
      >
        {b.logoUrl ? (
          <Image
            src={b.logoUrl}
            alt=""
            fill
            unoptimized={unoptimized}
            sizes="64px"
            className="object-cover"
          />
        ) : (
          b.name.slice(0, 1)
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5 text-[16px] font-bold text-foreground">
          <span className="truncate">{b.name}</span>
          {b.isVerified ? (
            <BadgeCheck
              className="size-4.5 shrink-0 text-sky-500"
              role="img"
              aria-label={copy.business.verified}
            />
          ) : null}
        </span>
        <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-text-secondary">
          {b.city ? (
            <span className="inline-flex items-center gap-1">
              <MapPin className="size-3.5 text-coral-500" aria-hidden="true" />
              {b.city}
            </span>
          ) : null}
          {b.rating ? (
            <span className="inline-flex items-center gap-1">
              <Star className="size-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
              {copy.business.rating(b.rating.average.toFixed(1), b.rating.count)}
            </span>
          ) : null}
        </span>
      </span>
      {b.slug ? (
        <span className="hidden shrink-0 items-center gap-1.5 rounded-pill border border-border px-3.5 py-2 text-[13px] font-semibold text-foreground transition-colors group-hover:border-transparent group-hover:bg-linear-to-r group-hover:from-accent-500 group-hover:via-violet-500 group-hover:to-coral-500 group-hover:text-white sm:inline-flex">
          {copy.business.view}
          <ArrowRight className="size-3.5" aria-hidden="true" />
        </span>
      ) : null}
    </>
  );
  return (
    <section aria-labelledby="job-business" className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className="h-6 w-1 rounded-full bg-linear-to-b from-accent-500 to-coral-500"
        />
        <h2
          id="job-business"
          className="font-display text-[20px] leading-7 font-extrabold tracking-tight text-foreground"
        >
          {copy.business.title}
        </h2>
      </div>
      {b.slug ? (
        <Link
          href={`/b/${b.slug}` as Route}
          className="group flex items-center gap-4 rounded-3xl border border-border bg-card p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-accent-300 hover:shadow-[0_24px_50px_-28px_rgb(79_70_229/0.45)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          {inner}
        </Link>
      ) : (
        <div className="flex items-center gap-4 rounded-3xl border border-border bg-card p-5 shadow-sm">
          {inner}
        </div>
      )}
    </section>
  );
}

export function SimilarJobs({ jobs }: { jobs: PublicJobCard[] }) {
  if (jobs.length === 0) return null;
  return (
    <section aria-labelledby="job-similar" className="flex flex-col gap-5">
      <div className="flex items-end justify-between gap-4">
        <h2
          id="job-similar"
          className="font-display text-[28px] leading-9 font-extrabold tracking-tight text-foreground"
        >
          <AccentTitle text={copy.sections.similar} accent="jobs" />
        </h2>
        <Link
          href="/jobs"
          className="inline-flex items-center gap-1 text-[14px] font-semibold text-primary hover:underline"
        >
          {copy.seeAllJobs}
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </div>
      <ul className="grid gap-4 md:grid-cols-2">
        {jobs.map((job, index) => (
          <li key={job.id}>
            <PublicJobCardView job={job} index={index} />
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Budget line for metadata ("₹1,500 – ₹3,000"). */
export function budgetText(job: Pick<PublicJobCard, "budgetMinPaise" | "budgetMaxPaise">) {
  return copy.budgetRange(
    formatINRCompact(job.budgetMinPaise),
    formatINRCompact(job.budgetMaxPaise),
  );
}
