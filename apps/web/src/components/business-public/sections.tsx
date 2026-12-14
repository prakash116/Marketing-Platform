import {
  deliverableLabel,
  formatINRCompact,
  jobSlug,
  LANGUAGES,
  type PublicBusinessProfile,
} from "@aurevia/shared";
import { format } from "date-fns";
import { ArrowRight, CalendarClock, Globe2, MapPin, Star } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { env } from "@/config/env";
import { cn } from "@/lib/utils";

import { businessPageCopy as copy } from "./copy";
import { BUSINESS_SECTION_IDS, type BusinessSectionKey } from "./section-model";

import type { Route } from "next";
import type { ReactNode } from "react";

const unoptimized = env.NEXT_PUBLIC_APP_ENV === "development";

type Props = { profile: PublicBusinessProfile };

/** Renders the given sections in order, each as a labelled landmark the sticky nav targets. */
export function BusinessSections({
  profile,
  keys,
}: {
  profile: PublicBusinessProfile;
  keys: BusinessSectionKey[];
}) {
  return (
    <>
      {keys.map((key) => {
        const Section = SECTIONS[key];
        return (
          <section
            key={key}
            id={BUSINESS_SECTION_IDS[key]}
            aria-labelledby={`${BUSINESS_SECTION_IDS[key]}-title`}
            className="scroll-mt-24"
          >
            <Section profile={profile} />
          </section>
        );
      })}
    </>
  );
}

function Heading({ sectionKey, aside }: { sectionKey: BusinessSectionKey; aside?: ReactNode }) {
  return (
    <div className="flex items-end justify-between gap-4">
      <h2
        id={`${BUSINESS_SECTION_IDS[sectionKey]}-title`}
        className="font-display text-[22px] leading-8 font-bold text-foreground sm:text-[24px]"
      >
        {copy.sections[sectionKey]}
      </h2>
      {aside ? <div className="text-[13px] text-muted-foreground">{aside}</div> : null}
    </div>
  );
}

function Empty({ children }: { children: ReactNode }) {
  return (
    <p className="mt-5 rounded-2xl border border-dashed border-border px-5 py-8 text-center text-[14px] text-muted-foreground">
      {children}
    </p>
  );
}

function Avatar({ name, url, size }: { name: string; url: string | null; size: number }) {
  return (
    <span
      className="relative flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary-soft font-bold text-primary-soft-foreground"
      style={{ width: size, height: size, fontSize: Math.round(size * 0.36) }}
    >
      {url ? (
        <Image
          src={url}
          alt=""
          fill
          unoptimized={unoptimized}
          sizes={`${size}px`}
          className="object-cover"
        />
      ) : (
        name.slice(0, 1)
      )}
    </span>
  );
}

/** Wraps `children` in a link to the creator's portfolio when they have a public one. */
function CreatorLink({
  username,
  name,
  className,
  children,
}: {
  username: string | null;
  name: string;
  className?: string;
  children: ReactNode;
}) {
  if (!username) return <span className={className}>{children}</span>;
  return (
    <Link
      href={`/c/${username}` as Route}
      aria-label={copy.connections.view(name)}
      className={cn(
        "rounded-xl hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        className,
      )}
    >
      {children}
    </Link>
  );
}

function AboutSection({ profile }: Props) {
  return (
    <div>
      <Heading sectionKey="about" />
      {profile.about ? (
        <p className="mt-4 max-w-3xl text-[15px] leading-7 whitespace-pre-line text-text-secondary">
          {profile.about}
        </p>
      ) : (
        <p className="mt-4 text-[14px] text-muted-foreground">{copy.about.empty}</p>
      )}
      {profile.languages.length ? (
        <p className="mt-4 text-[13px] text-text-secondary">
          <span className="font-semibold text-foreground">{copy.about.languages}:</span>{" "}
          {profile.languages
            .map((code) => LANGUAGES.find((l) => l.code === code)?.label ?? code)
            .join(" · ")}
        </p>
      ) : null}
    </div>
  );
}

function OpenJobsSection({ profile }: Props) {
  const jobs = profile.openJobs;
  return (
    <div>
      <Heading
        sectionKey="openJobs"
        aside={jobs.length ? copy.jobs.count(jobs.length) : undefined}
      />
      {jobs.length === 0 ? (
        <Empty>{copy.jobs.empty}</Empty>
      ) : (
        <ul className="mt-5 grid gap-4 md:grid-cols-2">
          {jobs.map((job) => (
            <li key={job.id}>
              <Link
                href={`/jobs/${jobSlug(job.id, job.title)}` as Route}
                aria-label={copy.jobs.view(job.title)}
                className="group flex h-full flex-col gap-3 rounded-2xl border border-border bg-card p-5 transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-[16px] leading-6 font-semibold text-foreground group-hover:text-primary">
                    {job.title}
                  </h3>
                  <span className="shrink-0 rounded-full bg-success-soft px-2.5 py-1 text-[13px] font-semibold text-success-soft-foreground tabular-nums">
                    {copy.jobs.budgetRange(
                      formatINRCompact(job.budgetMinPaise),
                      formatINRCompact(job.budgetMaxPaise),
                    )}
                  </span>
                </div>
                {job.deliverables.length ? (
                  <ul className="flex flex-wrap gap-1.5">
                    {job.deliverables.map((d) => (
                      <li
                        key={d}
                        className="rounded-full bg-muted px-2.5 py-1 text-[12px] font-medium text-text-secondary"
                      >
                        {deliverableLabel(d)}
                      </li>
                    ))}
                  </ul>
                ) : null}
                <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    {job.cityName ? (
                      <MapPin className="size-3.5" aria-hidden="true" />
                    ) : (
                      <Globe2 className="size-3.5" aria-hidden="true" />
                    )}
                    {job.cityName ?? copy.jobs.remote}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <CalendarClock className="size-3.5" aria-hidden="true" />
                    {copy.jobs.applyBy(format(new Date(job.applyBy), "d MMM"))}
                  </span>
                  <span className="ml-auto inline-flex items-center gap-1 font-semibold text-primary">
                    {copy.jobs.apply}
                    <ArrowRight
                      className="size-3.5 transition-transform group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function CollaborationsSection({ profile }: Props) {
  return (
    <div>
      <Heading sectionKey="collaborations" />
      <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {profile.collaborations.map((c, index) => (
          <li key={index}>
            <CreatorLink
              username={c.creator.username}
              name={c.creator.name}
              className="flex h-full items-center gap-3 rounded-2xl border border-border bg-card p-4"
            >
              <Avatar name={c.creator.name} url={c.creator.avatarUrl} size={44} />
              <span className="min-w-0">
                <span className="block truncate text-[14px] font-semibold text-foreground">
                  {c.creator.name}
                </span>
                <span className="block truncate text-[12px] text-text-secondary">
                  {copy.collaborations.with(c.title)}
                </span>
                <span className="block text-[12px] text-muted-foreground">
                  {copy.collaborations.completed(format(new Date(c.completedAt), "MMM yyyy"))}
                </span>
              </span>
            </CreatorLink>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Stars({ value }: { value: number }) {
  return (
    <span className="inline-flex gap-0.5" role="img" aria-label={copy.reviews.starsLabel(value)}>
      {[1, 2, 3, 4, 5].map((step) => (
        <Star
          key={step}
          aria-hidden="true"
          className={cn(
            "size-3.5",
            step <= Math.round(value) ? "fill-warning text-warning" : "text-border-strong",
          )}
        />
      ))}
    </span>
  );
}

function ReviewsSection({ profile }: Props) {
  const rating = profile.stats.rating;
  return (
    <div>
      <Heading
        sectionKey="reviews"
        aside={
          rating ? (
            <span className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-foreground">
              <Stars value={rating.average} />
              {rating.average.toFixed(1)}
              <span className="font-normal whitespace-nowrap text-muted-foreground">
                · {copy.stats.reviews(rating.count)}
              </span>
            </span>
          ) : null
        }
      />
      {profile.reviews.length === 0 ? (
        <Empty>{copy.reviews.empty}</Empty>
      ) : (
        <ul className="mt-5 grid gap-4 lg:grid-cols-2">
          {profile.reviews.map((review, index) => (
            <li
              key={index}
              className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-5"
            >
              <div className="flex items-center gap-3">
                <Avatar name={review.creator.name} url={review.creator.avatarUrl} size={40} />
                <p className="min-w-0 flex-1 truncate text-[14px] font-semibold text-foreground">
                  <CreatorLink username={review.creator.username} name={review.creator.name}>
                    {review.creator.name}
                  </CreatorLink>
                </p>
                <Stars value={review.rating} />
              </div>
              {review.text ? (
                <blockquote className="text-[14px] leading-6 text-text-secondary">
                  “{review.text}”
                </blockquote>
              ) : null}
              <p className="mt-auto text-[12px] text-muted-foreground">
                {format(new Date(review.createdAt), "d MMM yyyy")}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function ConnectionsSection({ profile }: Props) {
  const preview = profile.connectionsPreview;
  const more = Math.max(0, profile.connections - preview.length);
  return (
    <div>
      <Heading sectionKey="connections" aside={copy.connections.count(profile.connections)} />
      <ul className="mt-5 flex flex-wrap items-center gap-3">
        {preview.map((person, index) => (
          <li key={index} title={person.name}>
            <CreatorLink
              username={person.username}
              name={person.name}
              className="block rounded-full"
            >
              <span className="block rounded-full ring-2 ring-background">
                <Avatar name={person.name} url={person.avatarUrl} size={56} />
              </span>
            </CreatorLink>
          </li>
        ))}
        {more > 0 ? (
          <li className="flex size-14 items-center justify-center rounded-full bg-muted text-[13px] font-semibold text-text-secondary">
            +{more}
          </li>
        ) : null}
      </ul>
    </div>
  );
}

const SECTIONS: Record<BusinessSectionKey, (props: Props) => ReactNode> = {
  about: AboutSection,
  openJobs: OpenJobsSection,
  collaborations: CollaborationsSection,
  reviews: ReviewsSection,
  connections: ConnectionsSection,
};
