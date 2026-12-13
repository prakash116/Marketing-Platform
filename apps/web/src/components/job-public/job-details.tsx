import {
  deliverableLabel,
  formatINRCompact,
  type PublicJobCard,
  type PublicJobDetail,
} from "@aurevia/shared";
import { format, formatDistanceToNowStrict } from "date-fns";
import {
  BadgeCheck,
  CalendarCheck,
  CalendarClock,
  ChevronRight,
  Globe2,
  MapPin,
  Star,
  Users,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { PublicJobCardView } from "@/components/jobs-board/public-job-card";
import { env } from "@/config/env";

import { jobPageCopy as copy } from "./copy";

import type { Route } from "next";
import type { ReactNode } from "react";

const unoptimized = env.NEXT_PUBLIC_APP_ENV === "development";

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-3">
      <h2 id={id} className="font-display text-[18px] leading-7 font-bold text-foreground">
        {title}
      </h2>
      {children}
    </section>
  );
}

function Chips({ items }: { items: string[] }) {
  return (
    <ul className="flex flex-wrap gap-2">
      {items.map((item) => (
        <li
          key={item}
          className="rounded-full border border-border bg-card px-3 py-1.5 text-[13px] font-medium text-text-secondary"
        >
          {item}
        </li>
      ))}
    </ul>
  );
}

/** Breadcrumb, title, the business line and the key facts strip. */
export function JobHeader({ job }: { job: PublicJobDetail }) {
  return (
    <header className="flex flex-col gap-4">
      <nav aria-label={copy.breadcrumbLabel}>
        <ol className="flex items-center gap-1 text-[13px] text-muted-foreground">
          <li>
            <Link href="/jobs" className="rounded hover:text-primary hover:underline">
              {copy.breadcrumbJobs}
            </Link>
          </li>
          <li aria-hidden="true">
            <ChevronRight className="size-3.5" />
          </li>
          <li aria-current="page" className="truncate text-text-secondary">
            {job.title}
          </li>
        </ol>
      </nav>
      <h1 className="font-display text-[28px] leading-9 font-bold tracking-tight text-foreground sm:text-[36px] sm:leading-11">
        {job.title}
      </h1>
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[14px] text-text-secondary">
        {job.business.slug ? (
          <Link
            href={`/b/${job.business.slug}` as Route}
            className="font-semibold text-foreground hover:text-primary hover:underline"
          >
            {job.business.name}
          </Link>
        ) : (
          <span className="font-semibold text-foreground">{job.business.name}</span>
        )}
        {job.business.isVerified ? (
          <BadgeCheck
            className="size-4 text-primary"
            role="img"
            aria-label={copy.business.verified}
          />
        ) : null}
        <span aria-hidden="true">·</span>
        <span suppressHydrationWarning>
          {copy.posted(formatDistanceToNowStrict(new Date(job.createdAt), { addSuffix: true }))}
        </span>
      </p>

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Fact icon={job.city ? MapPin : Globe2} label={copy.location}>
          {job.city ? `${job.city.name}, ${job.city.state}` : copy.remote}
        </Fact>
        <Fact icon={CalendarClock} label={copy.applyBy}>
          {format(new Date(job.applyBy), "d MMM yyyy")}
        </Fact>
        <Fact icon={CalendarCheck} label={copy.deliverBy}>
          {format(new Date(job.deliverBy), "d MMM yyyy")}
        </Fact>
        <Fact icon={Users} label={copy.creatorsLabel}>
          {copy.creatorsNeeded(job.creatorsNeeded)}
        </Fact>
      </dl>
    </header>
  );
}

function Fact({
  icon: Icon,
  label,
  children,
}: {
  icon: typeof MapPin;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-border bg-card px-4 py-3">
      <dt className="flex items-center gap-1.5 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
        <Icon className="size-3.5" aria-hidden="true" />
        {label}
      </dt>
      <dd className="mt-1 text-[14px] font-semibold text-foreground">{children}</dd>
    </div>
  );
}

/** Deliverables, who they're looking for, categories, the brief and reference files. */
export function JobBody({ job }: { job: PublicJobDetail }) {
  return (
    <div className="flex flex-col gap-8">
      <Section id="job-deliverables" title={copy.sections.deliverables}>
        <Chips items={job.deliverables.map((d) => deliverableLabel(d))} />
      </Section>
      <Section id="job-creator-types" title={copy.sections.creatorTypes}>
        {job.creatorTypes.length ? (
          <Chips items={job.creatorTypes} />
        ) : (
          <p className="text-[14px] text-text-secondary">{copy.anyCreator}</p>
        )}
      </Section>
      {job.categories.length ? (
        <Section id="job-categories" title={copy.sections.categories}>
          <Chips items={job.categories} />
        </Section>
      ) : null}
      <Section id="job-brief" title={copy.sections.brief}>
        <div className="rounded-2xl border border-border bg-card p-5 text-[15px] leading-7 whitespace-pre-line text-text-secondary">
          {job.description}
        </div>
      </Section>
      {job.referenceFiles.length ? (
        <Section id="job-references" title={copy.sections.references}>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {job.referenceFiles.map((file, index) => (
              <li key={file.id}>
                <a
                  href={file.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={copy.openReference(index + 1)}
                  className="relative block aspect-[4/3] overflow-hidden rounded-xl border border-border bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  <Image
                    src={file.thumbUrl ?? file.url}
                    alt={copy.referenceAlt(index + 1)}
                    fill
                    unoptimized={unoptimized}
                    sizes="(min-width: 640px) 220px, 45vw"
                    className="object-cover transition-transform hover:scale-[1.03]"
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
      <span className="relative flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-primary-soft text-[18px] font-bold text-primary-soft-foreground">
        {b.logoUrl ? (
          <Image
            src={b.logoUrl}
            alt=""
            fill
            unoptimized={unoptimized}
            sizes="56px"
            className="object-cover"
          />
        ) : (
          b.name.slice(0, 1)
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1 text-[15px] font-semibold text-foreground">
          <span className="truncate">{b.name}</span>
          {b.isVerified ? (
            <BadgeCheck
              className="size-4 shrink-0 text-primary"
              role="img"
              aria-label={copy.business.verified}
            />
          ) : null}
        </span>
        <span className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[13px] text-text-secondary">
          {b.city ? (
            <span className="inline-flex items-center gap-1">
              <MapPin className="size-3.5" aria-hidden="true" />
              {b.city}
            </span>
          ) : null}
          {b.rating ? (
            <span className="inline-flex items-center gap-1">
              <Star className="size-3.5 fill-warning text-warning" aria-hidden="true" />
              {copy.business.rating(b.rating.average.toFixed(1), b.rating.count)}
            </span>
          ) : null}
        </span>
        {b.slug ? (
          <span className="mt-1 inline-flex items-center gap-0.5 text-[13px] font-semibold text-primary">
            {copy.business.view}
            <ChevronRight className="size-3.5" aria-hidden="true" />
          </span>
        ) : null}
      </span>
    </>
  );
  return (
    <section aria-labelledby="job-business" className="flex flex-col gap-3">
      <h2
        id="job-business"
        className="font-display text-[18px] leading-7 font-bold text-foreground"
      >
        {copy.business.title}
      </h2>
      {b.slug ? (
        <Link
          href={`/b/${b.slug}` as Route}
          className="flex items-center gap-4 rounded-2xl border border-border bg-card p-4 transition-colors hover:border-primary/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          {inner}
        </Link>
      ) : (
        <div className="flex items-center gap-4 rounded-2xl border border-border bg-card p-4">
          {inner}
        </div>
      )}
    </section>
  );
}

export function SimilarJobs({ jobs }: { jobs: PublicJobCard[] }) {
  if (jobs.length === 0) return null;
  return (
    <section aria-labelledby="job-similar" className="flex flex-col gap-4">
      <div className="flex items-end justify-between gap-4">
        <h2
          id="job-similar"
          className="font-display text-[22px] leading-8 font-bold text-foreground"
        >
          {copy.sections.similar}
        </h2>
        <Link href="/jobs" className="text-[14px] font-semibold text-primary hover:underline">
          {copy.seeAllJobs}
        </Link>
      </div>
      <ul className="grid gap-4 md:grid-cols-2">
        {jobs.map((job) => (
          <li key={job.id}>
            <PublicJobCardView job={job} />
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
