"use client";

import { formatFollowers, formatINRCompact, type PublicCreatorProfile } from "@aurevia/shared";
import { ArrowRight, Globe, Languages, MapPin, Plane, UsersRound } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { useSession } from "@/hooks/use-session";
import { cn } from "@/lib/utils";

import { aboutCopy, heroCopy, sidebarCopy } from "./copy";
import { availabilityPill, GRADIENT_BUTTON } from "./hero";
import { HireDialog } from "./hire-dialog";
import { SECTION_LABELS, sectionId } from "./sections";

import type { Route } from "next";

const WORK_MODE_ICON = { REMOTE: Globe, ON_SITE: MapPin, TRAVEL: Plane } as const;

/**
 * Desktop-only sticky card beside the sections: the facts a business checks before
 * reaching out (starting rate, availability, city, languages, work modes, reach) with
 * Hire + Connect, and quick links to each section. Hidden for the owner; the buttons
 * follow the hero's viewer rules.
 */
export function ProfileSidebar({ profile }: { profile: PublicCreatorProfile }) {
  const { user, hydrated } = useSession();
  const [hireOpen, setHireOpen] = useState(false);

  const isSelf =
    profile.viewer.isSelf || (hydrated && user?.profiles.creator?.username === profile.username);
  const role = hydrated ? (user?.activeRole ?? null) : null;
  const loginNext = `/login?next=${encodeURIComponent(`/c/${profile.username}`)}` as Route;

  const prices = profile.rateGroups.flatMap((group) => group.rates.map((rate) => rate.pricePaise));
  const from = prices.length ? Math.min(...prices) : null;
  const availability = availabilityPill(profile);

  const facts = [
    profile.city
      ? {
          icon: MapPin,
          label: sidebarCopy.basedIn,
          value: `${profile.city.name}, ${profile.city.state}`,
        }
      : null,
    profile.languages.length
      ? {
          icon: Languages,
          label: sidebarCopy.speaks,
          value: profile.languages.map((l) => l.label).join(", "),
        }
      : null,
    profile.settings.showFollowerCounts
      ? {
          icon: UsersRound,
          label: sidebarCopy.reach,
          value: formatFollowers(profile.stats.totalFollowers),
        }
      : null,
  ].filter((fact): fact is NonNullable<typeof fact> => fact !== null);

  return (
    <aside className="hidden lg:block">
      <div className="sticky top-20 flex flex-col gap-4">
        <div className="relative isolate overflow-hidden rounded-3xl border border-border bg-card p-5 shadow-[0_24px_50px_-30px_rgb(79_70_229/0.35)]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-28 bg-linear-to-b from-accent-50 to-transparent dark:from-accent-500/10"
          />
          <p className="text-[11px] font-bold tracking-[0.14em] text-muted-foreground uppercase">
            {sidebarCopy.title}
          </p>
          <p className="mt-1 font-display text-[22px] leading-7 font-extrabold tracking-[-0.02em] text-foreground">
            {profile.displayName}
          </p>

          {from !== null ? (
            <div className="mt-4 rounded-2xl bg-linear-to-br from-[#161436] to-[#3b2f8f] p-4 text-white">
              <p className="text-[11px] font-semibold tracking-wide text-white/70 uppercase">
                {sidebarCopy.startingFrom}
              </p>
              <p className="mt-1 flex items-baseline gap-2">
                <span className="font-display text-[30px] leading-9 font-extrabold tabular-nums">
                  {formatINRCompact(from)}
                </span>
                <span className="text-[12px] text-white/70">{sidebarCopy.perDeliverable}</span>
              </p>
              {profile.sections.includes("rates") ? (
                <a
                  href={`#${sectionId("rates")}`}
                  className="mt-2 inline-flex items-center gap-1 text-[13px] font-semibold text-[#ffb39c] hover:underline"
                >
                  {sidebarCopy.rates} <ArrowRight className="size-3.5" aria-hidden="true" />
                </a>
              ) : null}
            </div>
          ) : null}

          <dl className="mt-4 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-3 text-[13px]">
              <dt className="text-muted-foreground">{sidebarCopy.availability}</dt>
              <dd>
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-pill px-2.5 py-1 text-[12px] font-semibold",
                    availability.className,
                  )}
                >
                  {availability.icon}
                  {availability.label}
                </span>
              </dd>
            </div>
            {facts.map((fact) => (
              <div key={fact.label} className="flex items-center justify-between gap-3 text-[13px]">
                <dt className="inline-flex items-center gap-1.5 text-muted-foreground">
                  <fact.icon className="size-3.5" aria-hidden="true" />
                  {fact.label}
                </dt>
                <dd className="truncate text-right font-semibold text-foreground">{fact.value}</dd>
              </div>
            ))}
            {profile.workModes.length ? (
              <div className="flex items-start justify-between gap-3 text-[13px]">
                <dt className="text-muted-foreground">{sidebarCopy.worksAs}</dt>
                <dd className="flex flex-wrap justify-end gap-1">
                  {profile.workModes.map((mode) => {
                    const Icon = WORK_MODE_ICON[mode];
                    return (
                      <span
                        key={mode}
                        className="inline-flex items-center gap-1 rounded-pill bg-muted px-2 py-0.5 text-[12px] font-medium text-foreground"
                      >
                        <Icon className="size-3" aria-hidden="true" />
                        {aboutCopy.workModes[mode]}
                      </span>
                    );
                  })}
                </dd>
              </div>
            ) : null}
          </dl>

          {!isSelf ? (
            <div className="mt-5 flex flex-col gap-2">
              {role === "BUSINESS" ? (
                <Button size="lg" className={GRADIENT_BUTTON} onClick={() => setHireOpen(true)}>
                  {heroCopy.hireMe}
                </Button>
              ) : (
                <Button size="lg" className={GRADIENT_BUTTON} asChild>
                  <Link href={loginNext} prefetch={false}>
                    {heroCopy.hireMe}
                  </Link>
                </Button>
              )}
              <Button size="lg" variant="secondary" asChild>
                <Link href={role === null ? loginNext : "/creator/connections"} prefetch={false}>
                  {heroCopy.connect}
                </Link>
              </Button>
            </div>
          ) : null}
        </div>

        {profile.sections.length > 1 ? (
          <nav
            aria-label={sidebarCopy.jumpTo}
            className="rounded-3xl border border-border bg-card p-3"
          >
            <p className="px-2 pt-1 pb-2 text-[11px] font-bold tracking-[0.14em] text-muted-foreground uppercase">
              {sidebarCopy.jumpTo}
            </p>
            <ul className="flex flex-col">
              {profile.sections.map((key, index) => (
                <li key={key}>
                  <a
                    href={`#${sectionId(key)}`}
                    className="group flex items-center gap-3 rounded-xl px-2 py-2 text-[14px] font-medium text-text-secondary transition hover:bg-muted hover:text-foreground"
                  >
                    <span className="flex size-6 items-center justify-center rounded-full bg-accent-50 font-display text-[11px] font-bold text-accent-700 tabular-nums dark:bg-accent-500/15 dark:text-accent-200">
                      {index + 1}
                    </span>
                    {SECTION_LABELS[key]}
                    <ArrowRight
                      className="ml-auto size-3.5 opacity-0 transition group-hover:translate-x-0.5 group-hover:opacity-100"
                      aria-hidden="true"
                    />
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        ) : null}
      </div>

      {role === "BUSINESS" && !isSelf ? (
        <HireDialog
          open={hireOpen}
          onOpenChange={setHireOpen}
          creatorName={profile.displayName}
          inviteId={profile.inviteId}
        />
      ) : null}
    </aside>
  );
}
