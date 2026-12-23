import { EXPERIENCE_TYPES } from "@aurevia/shared";
import { format } from "date-fns";
import { Award, Building2, ExternalLink, MapPin } from "lucide-react";
import Image from "next/image";

import { Badge } from "@/components/ui/badge";
import { env } from "@/config/env";

import { experienceCopy, trainingCopy } from "./copy";
import { SectionHeading } from "./section-heading";

import type { SectionProps } from "./sections";

const unoptimized = env.NEXT_PUBLIC_APP_ENV === "development";

const month = (iso: string) => format(new Date(`${iso}T00:00:00`), "MMM yyyy");

const typeLabel = (value: string) =>
  EXPERIENCE_TYPES.find((t) => t.value === value)?.label ?? value;

/** Vertical timeline of roles and collaborations, newest first (the creator's order). */
export function ExperienceSection({ profile }: SectionProps) {
  return (
    <div>
      <SectionHeading sectionKey="experience">{experienceCopy.title}</SectionHeading>
      <ol className="relative mt-6 flex flex-col pl-6 before:absolute before:inset-y-1 before:left-0 before:w-px before:bg-linear-to-b before:from-accent-500 before:via-violet-400 before:to-coral-500/30 sm:pl-8">
        {profile.experience.map((item, index) => (
          <li key={index} className="relative pb-8 last:pb-0">
            <span
              aria-hidden="true"
              className="absolute top-1 -left-6 flex size-9 -translate-x-1/2 items-center justify-center overflow-hidden rounded-full bg-card shadow-sm ring-2 ring-accent-200 sm:-left-8 dark:ring-accent-500/40"
            >
              {item.logoUrl ? (
                <Image
                  src={item.logoUrl}
                  alt=""
                  width={36}
                  height={36}
                  unoptimized={unoptimized}
                  className="size-full object-cover"
                />
              ) : (
                <Building2 className="size-4 text-muted-foreground" />
              )}
            </span>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <h3 className="text-[15px] font-semibold text-foreground">{item.title}</h3>
              <Badge>{typeLabel(item.type)}</Badge>
            </div>
            <p className="mt-0.5 text-[14px] text-text-secondary">{item.organisation}</p>
            <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[12.5px] text-muted-foreground">
              <span>
                {month(item.startDate)} –{" "}
                {item.isCurrent || !item.endDate ? experienceCopy.present : month(item.endDate)}
              </span>
              {item.location ? (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="size-3" aria-hidden="true" />
                  {item.location}
                </span>
              ) : null}
            </p>
            {item.description ? (
              <p className="mt-2 max-w-prose text-[13.5px] leading-6 text-text-secondary">
                {item.description}
              </p>
            ) : null}
          </li>
        ))}
      </ol>
    </div>
  );
}

/** Small badge cards: certificate thumb (when uploaded), name, institute, year, credential link. */
export function TrainingSection({ profile }: SectionProps) {
  return (
    <div>
      <SectionHeading sectionKey="training">{trainingCopy.title}</SectionHeading>
      <ul className="mt-5 grid gap-3 sm:grid-cols-2">
        {profile.training.map((item, index) => (
          <li
            key={index}
            className="flex items-start gap-3 rounded-3xl border border-border bg-card p-4 transition hover:-translate-y-0.5 hover:shadow-[0_18px_30px_-20px_rgb(79_70_229/0.45)]"
          >
            {item.certificateThumbUrl ? (
              <span className="relative size-14 shrink-0 overflow-hidden rounded-lg ring-1 ring-border">
                <Image
                  src={item.certificateThumbUrl}
                  alt={trainingCopy.certificateAlt(item.name)}
                  fill
                  unoptimized={unoptimized}
                  sizes="56px"
                  className="object-cover"
                />
              </span>
            ) : (
              <span className="flex size-14 shrink-0 items-center justify-center rounded-lg bg-primary-soft">
                <Award className="size-6 text-primary" aria-hidden="true" />
              </span>
            )}
            <div className="min-w-0">
              <h3 className="text-[14px] leading-5 font-semibold text-foreground">{item.name}</h3>
              <p className="mt-0.5 text-[13px] text-muted-foreground">
                {item.institute} · {item.year}
              </p>
              {item.credentialUrl ? (
                <a
                  href={item.credentialUrl}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  className="mt-1.5 inline-flex items-center gap-1 text-[13px] font-semibold text-primary hover:underline"
                >
                  {trainingCopy.viewCredential}
                  <ExternalLink className="size-3.5" aria-hidden="true" />
                </a>
              ) : null}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
