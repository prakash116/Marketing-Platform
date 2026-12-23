import { Globe, MapPin, Plane, Users } from "lucide-react";

import { cn } from "@/lib/utils";

import { aboutCopy } from "./copy";
import { SectionHeading } from "./section-heading";

import type { SectionProps } from "./sections";

const WORK_MODE_ICON = { REMOTE: Globe, ON_SITE: MapPin, TRAVEL: Plane } as const;
const CHIP_TONES = [
  "bg-accent-50 text-accent-700 dark:bg-accent-500/15 dark:text-accent-200",
  "bg-pink-50 text-pink-700 dark:bg-pink-500/15 dark:text-pink-200",
  "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-200",
  "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-200",
];

/** Bio (line breaks kept), niche chips, languages, work modes, and the audience snapshot. */
export function AboutSection({ profile }: SectionProps) {
  const chips = [...profile.types, ...profile.categories];
  const { audience } = profile;
  const hasAudience =
    audience &&
    (audience.topCities.length > 0 || Boolean(audience.ageRange) || Boolean(audience.genderSplit));

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
      <div>
        <SectionHeading sectionKey="about">{aboutCopy.title}</SectionHeading>
        {profile.bio ? (
          <div className="mt-4 max-w-prose">
            <span
              aria-hidden="true"
              className="block font-serif-accent text-[64px] leading-[0.55] font-semibold text-accent-300 italic select-none dark:text-accent-500/40"
            >
              “
            </span>
            <p className="mt-1 text-[17px] leading-8 whitespace-pre-line text-foreground/85">
              {profile.bio}
            </p>
          </div>
        ) : null}

        {chips.length ? (
          <ul className="mt-5 flex flex-wrap gap-2" aria-label={aboutCopy.niche}>
            {chips.map((item, index) => (
              <li
                key={item.slug}
                className={cn(
                  "rounded-pill px-3 py-1.5 text-[13px] font-semibold",
                  CHIP_TONES[index % CHIP_TONES.length],
                )}
              >
                {item.name}
              </li>
            ))}
          </ul>
        ) : null}

        <dl className="mt-6 grid gap-3 sm:grid-cols-2">
          {profile.languages.length ? (
            <div className="rounded-2xl border border-border bg-card px-4 py-3">
              <dt className="text-[12px] font-semibold tracking-wide text-muted-foreground uppercase">
                {aboutCopy.languages}
              </dt>
              <dd className="mt-1 text-[14px] text-foreground">
                {profile.languages.map((l) => l.label).join(", ")}
              </dd>
            </div>
          ) : null}
          {profile.workModes.length ? (
            <div className="rounded-2xl border border-border bg-card px-4 py-3">
              <dt className="text-[12px] font-semibold tracking-wide text-muted-foreground uppercase">
                {aboutCopy.availableFor}
              </dt>
              <dd className="mt-1.5 flex flex-wrap gap-1.5">
                {profile.workModes.map((mode) => {
                  const Icon = WORK_MODE_ICON[mode];
                  return (
                    <span
                      key={mode}
                      className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-[13px] font-medium text-foreground"
                    >
                      <Icon className="size-3.5 text-muted-foreground" aria-hidden="true" />
                      {aboutCopy.workModes[mode]}
                    </span>
                  );
                })}
              </dd>
            </div>
          ) : null}
        </dl>
      </div>

      {hasAudience ? (
        <aside className="relative overflow-hidden rounded-3xl border border-border bg-linear-to-br from-accent-50 via-card to-[#ffe9e1] p-5 dark:from-accent-500/10 dark:via-card dark:to-coral-500/10">
          <h3 className="flex items-center gap-2 text-[14px] font-semibold text-foreground">
            <Users className="size-4 text-primary" aria-hidden="true" />
            {aboutCopy.audienceTitle}
          </h3>
          <p className="mt-0.5 text-[12px] text-muted-foreground">{aboutCopy.audienceNote}</p>
          <dl className="mt-4 flex flex-col gap-3 text-[14px]">
            {audience.topCities.length ? (
              <div>
                <dt className="text-[12px] font-medium text-muted-foreground">
                  {aboutCopy.topCities}
                </dt>
                <dd className="mt-0.5 font-medium text-foreground">
                  {audience.topCities.join(", ")}
                </dd>
              </div>
            ) : null}
            {audience.ageRange ? (
              <div>
                <dt className="text-[12px] font-medium text-muted-foreground">
                  {aboutCopy.ageRange}
                </dt>
                <dd className="mt-0.5 font-medium text-foreground">{audience.ageRange}</dd>
              </div>
            ) : null}
            {audience.genderSplit ? (
              <div>
                <dt className="text-[12px] font-medium text-muted-foreground">
                  {aboutCopy.genderSplit}
                </dt>
                <dd className="mt-1.5">
                  <GenderBar split={audience.genderSplit} />
                </dd>
              </div>
            ) : null}
          </dl>
        </aside>
      ) : null}
    </div>
  );
}

function GenderBar({ split }: { split: { female?: number; male?: number; other?: number } }) {
  const parts = [
    { label: aboutCopy.female, value: split.female ?? 0, className: "bg-primary" },
    { label: aboutCopy.male, value: split.male ?? 0, className: "bg-info" },
    { label: aboutCopy.other, value: split.other ?? 0, className: "bg-accent" },
  ].filter((p) => p.value > 0);
  if (parts.length === 0) return null;
  return (
    <>
      <div
        className="flex h-2.5 w-full overflow-hidden rounded-full bg-muted"
        role="img"
        aria-label={parts.map((p) => `${p.label} ${p.value}%`).join(", ")}
      >
        {parts.map((p) => (
          <span key={p.label} className={p.className} style={{ width: `${p.value}%` }} />
        ))}
      </div>
      <ul
        className="mt-1.5 flex flex-wrap gap-x-3 text-[12px] text-text-secondary"
        aria-hidden="true"
      >
        {parts.map((p) => (
          <li key={p.label} className="inline-flex items-center gap-1.5">
            <span className={`size-2 rounded-full ${p.className}`} />
            {p.label} {p.value}%
          </li>
        ))}
      </ul>
    </>
  );
}
