"use client";

import { formatFollowers, type PublicCreatorProfile } from "@aurevia/shared";
import { format } from "date-fns";
import {
  BadgeCheck,
  Briefcase,
  Building2,
  CalendarClock,
  CircleDot,
  Languages,
  MapPin,
  Pencil,
  Sparkles,
  Star,
  UserPlus,
  Users,
  UsersRound,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState, type ReactNode } from "react";

import { MessageButton } from "@/components/chat/message-button";
import { ConnectButton } from "@/components/connections/connect-button";
import { Button } from "@/components/ui/button";
import { env } from "@/config/env";
import { useSession } from "@/hooks/use-session";
import { usePublicViewer } from "@/lib/api/public";
import { cn } from "@/lib/utils";

import { heroCopy, shareCopy } from "./copy";
import { HireDialog } from "./hire-dialog";
import { ShareMenu } from "./share-menu";

import type { Route } from "next";

const unoptimized = env.NEXT_PUBLIC_APP_ENV === "development";

export interface PortfolioHeroProps {
  profile: PublicCreatorProfile;
  /** `aurevia_role` cookie from the server: pre-renders the right buttons before hydration. */
  roleHint: string | null;
}

/**
 * Cinematic cover: the photo sits under a dark bottom gradient, grain and a faint dot grid,
 * so on desktop the identity block (gradient-ring avatar, niche pill, name, headline, meta)
 * and the actions sit on the cover itself in white. On phones the same block flows below
 * the cover in the page colours. A row of coloured stat tiles follows. Actions are viewer
 * aware:
 *   logged out → Hire/Connect/Message go to /login?next=…
 *   business   → Hire opens the invite dialog
 *   creator    → Connect/Message
 *   the owner  → "Edit portfolio"
 */
export function PortfolioHero({ profile, roleHint }: PortfolioHeroProps) {
  const { user, hydrated } = useSession();
  const viewer = usePublicViewer("creator", profile.username, profile.viewer, hydrated && !!user);
  const [hireOpen, setHireOpen] = useState(false);

  // Before the session settles, trust the cookie hint so a signed-in viewer never sees "Log in".
  const role = hydrated ? (user?.activeRole ?? null) : roleHint;
  // The server fetch has no bearer token, so the API's isSelf is only true for client-side
  // refetches; match the signed-in creator's username as well so the owner sees "Edit".
  const isSelf =
    viewer.isSelf || (hydrated && user?.profiles.creator?.username === profile.username);
  const loginNext = `/login?next=${encodeURIComponent(`/c/${profile.username}`)}` as Route;

  const availability = availabilityPill(profile, true);
  const stats = statItems(profile);
  const niche = profile.types[0]?.name ?? profile.categories[0]?.name ?? null;

  return (
    <header className="relative isolate">
      {/* Cover */}
      <div className="relative h-[240px] w-full overflow-hidden bg-[#161436] sm:h-[320px] lg:h-[460px]">
        {profile.coverUrl ? (
          <Image
            src={profile.coverUrl}
            alt={heroCopy.coverAlt}
            fill
            preload
            unoptimized={unoptimized}
            sizes="100vw"
            className="object-cover"
          />
        ) : (
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-linear-to-br from-[#161436] via-[#2b2a6e] to-[#6d4bd8]"
          />
        )}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          {/* Dark bottom wash so white text and the avatar ring always read. */}
          <div className="absolute inset-0 bg-linear-to-t from-slate-950/90 via-slate-950/35 to-slate-950/10" />
          <div className="absolute inset-0 bg-linear-to-r from-slate-950/50 via-transparent to-transparent" />
          {/* Dot grid, top-right, fading out. */}
          <div className="absolute inset-0 bg-[radial-gradient(rgb(255_255_255/0.45)_1px,transparent_1px)] [mask-image:radial-gradient(ellipse_at_top_right,black,transparent_60%)] bg-size-[22px_22px] opacity-40" />
          <div className="absolute inset-0 bg-noise opacity-[0.14] mix-blend-overlay" />
          {/* Gradient hairline along the bottom edge. */}
          <div className="absolute inset-x-0 bottom-0 h-px bg-linear-to-r from-accent-500 via-violet-400 to-coral-500 opacity-80" />
        </div>

        {/* Floating platform chips (desktop): the creator's reach at a glance. */}
        {profile.platforms.length && profile.settings.showFollowerCounts ? (
          <ul
            aria-label={heroCopy.platformsLabel}
            className="absolute top-6 right-6 hidden gap-2 lg:flex"
          >
            {profile.platforms.slice(0, 3).map((platform) => (
              <li
                key={`${platform.platform}-${platform.handle}`}
                className="inline-flex items-center gap-2 rounded-pill border border-white/15 bg-white/10 py-1.5 pr-3.5 pl-2 text-[13px] text-white backdrop-blur-md"
              >
                <span className="flex size-6 items-center justify-center rounded-full bg-white/90 text-slate-900">
                  <PlatformGlyph platform={platform.platform} />
                </span>
                <span className="font-display font-bold tabular-nums">
                  {formatFollowers(platform.followers)}
                </span>
                <span className="text-white/70">@{platform.handle}</span>
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      <div className="mx-auto max-w-400 px-4 sm:px-6 lg:w-[92%] lg:px-0">
        {/* Identity block: overlaps the cover bottom on desktop, flows under it on phones. */}
        <div className="relative -mt-14 flex flex-col gap-5 sm:-mt-16 lg:-mt-44 lg:flex-row lg:items-end lg:justify-between lg:gap-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:gap-5">
            <div className="relative size-28 shrink-0 rounded-full bg-linear-to-br from-accent-500 via-violet-500 to-coral-500 p-1 shadow-[0_20px_40px_-20px_rgb(15_23_42/0.6)] sm:size-32 lg:size-40">
              <div className="relative size-full overflow-hidden rounded-full bg-card ring-4 ring-background lg:ring-[#0b0d1a]/80">
                {profile.avatarUrl ? (
                  <Image
                    src={profile.avatarUrl}
                    alt={heroCopy.avatarAlt(profile.displayName)}
                    fill
                    preload
                    unoptimized={unoptimized}
                    sizes="160px"
                    className="object-cover"
                  />
                ) : (
                  <span className="flex size-full items-center justify-center bg-linear-to-br from-accent-500 to-coral-500 font-display text-5xl font-bold text-white">
                    {profile.displayName.slice(0, 1)}
                  </span>
                )}
              </div>
              {profile.availability === "OPEN" ? (
                <span
                  aria-hidden="true"
                  className="absolute right-2 bottom-2 size-5 rounded-full bg-emerald-400 ring-4 ring-background lg:ring-[#0b0d1a]"
                />
              ) : null}
            </div>

            <div className="min-w-0 lg:pb-2 lg:text-white">
              {niche ? (
                <span className="inline-flex h-7 items-center gap-1.5 rounded-pill border border-accent-200 bg-accent-50 px-2.5 text-[11px] font-bold tracking-[0.12em] text-accent-700 uppercase lg:border-white/20 lg:bg-white/10 lg:text-white/90 lg:backdrop-blur-sm">
                  <Sparkles
                    className="size-3 text-coral-500 lg:text-[#ffb39c]"
                    aria-hidden="true"
                  />
                  {niche}
                </span>
              ) : null}
              <h1 className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 font-display text-[30px] leading-9 font-extrabold tracking-[-0.02em] text-foreground sm:text-[38px] sm:leading-11 lg:text-[48px] lg:leading-[1.05] lg:text-white">
                {profile.displayName}
                {profile.isVerified ? (
                  <span
                    className="inline-flex items-center gap-1 rounded-pill bg-sky-50 px-2.5 py-1 text-[12px] font-semibold tracking-normal text-sky-700 ring-1 ring-sky-200 lg:bg-white/15 lg:text-white lg:ring-white/25"
                    title={heroCopy.verified}
                  >
                    <BadgeCheck
                      className="size-4 fill-sky-500 text-white lg:fill-sky-400"
                      aria-hidden="true"
                    />
                    {heroCopy.verified}
                  </span>
                ) : null}
              </h1>
              {profile.headline ? (
                <p className="mt-1.5 max-w-xl text-[16px] leading-6 text-text-secondary sm:text-[17px] lg:text-white/80">
                  {profile.headline}
                </p>
              ) : null}

              <ul className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px] text-text-secondary lg:text-white/80">
                <li className="text-muted-foreground lg:text-white/60">@{profile.username}</li>
                {profile.city ? (
                  <li className="inline-flex items-center gap-1">
                    <MapPin className="size-3.5" aria-hidden="true" />
                    {profile.city.name}, {profile.city.state}
                  </li>
                ) : null}
                {profile.languages.length ? (
                  <li className="inline-flex items-center gap-1">
                    <Languages className="size-3.5" aria-hidden="true" />
                    {profile.languages.map((l) => l.label).join(" · ")}
                  </li>
                ) : null}
                <li>
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-pill px-2.5 py-1 text-[12px] font-semibold",
                      availability.className,
                    )}
                  >
                    {availability.icon}
                    {availability.label}
                  </span>
                </li>
              </ul>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 lg:pb-3">
            <ShareMenu
              url={profile.portfolioUrl}
              text={shareCopy.text(profile.displayName)}
              className="lg:border-white/25 lg:bg-white/10 lg:text-white lg:backdrop-blur-md lg:hover:bg-white/20"
            />
            {isSelf ? (
              <Button asChild>
                <Link href="/creator/portfolio">
                  <Pencil aria-hidden="true" /> {heroCopy.editPortfolio}
                </Link>
              </Button>
            ) : role === null ? (
              <>
                <Button
                  variant="secondary"
                  className="lg:border-white/25 lg:bg-white/10 lg:text-white lg:backdrop-blur-md lg:hover:bg-white/20"
                  asChild
                >
                  <Link href={loginNext} prefetch={false}>
                    <UserPlus aria-hidden="true" /> {heroCopy.connect}
                  </Link>
                </Button>
                <Button className={GRADIENT_BUTTON} asChild>
                  <Link href={loginNext} prefetch={false}>
                    {heroCopy.hireMe}
                  </Link>
                </Button>
              </>
            ) : (
              <>
                <ConnectButton
                  target={{ creatorId: profile.inviteId }}
                  status={viewer.connectionStatus}
                  name={profile.displayName}
                />
                {role === "BUSINESS" ? (
                  <>
                    <MessageButton
                      target={{ creatorId: profile.inviteId }}
                      canMessage={viewer.canMessage}
                      ariaLabel={heroCopy.messageNamed(profile.displayName)}
                    />
                    <Button className={GRADIENT_BUTTON} onClick={() => setHireOpen(true)}>
                      {heroCopy.hireMe}
                    </Button>
                  </>
                ) : null}
              </>
            )}
          </div>
        </div>

        {/* Stats */}
        <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:mt-8 lg:grid-cols-5">
          {stats.map((stat) => (
            <div
              key={stat.label}
              className="group relative flex items-center gap-3 overflow-hidden rounded-2xl border border-border bg-card px-4 py-3.5 transition hover:-translate-y-0.5 hover:shadow-[0_18px_30px_-20px_rgb(79_70_229/0.5)]"
            >
              <span
                className={cn(
                  "flex size-10 shrink-0 items-center justify-center rounded-xl",
                  stat.tone,
                )}
              >
                {stat.icon}
              </span>
              <div className="min-w-0">
                <dd className="font-display text-[22px] leading-7 font-extrabold text-foreground tabular-nums">
                  {stat.value}
                </dd>
                <dt className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                  {stat.label}
                </dt>
              </div>
            </div>
          ))}
        </dl>
      </div>

      {role === "BUSINESS" && !isSelf ? (
        <HireDialog
          open={hireOpen}
          onOpenChange={setHireOpen}
          creatorName={profile.displayName}
          inviteId={profile.inviteId}
        />
      ) : null}
    </header>
  );
}

/** Brand gradient primary button; shared by the hero, the sidebar and the closing band. */
export const GRADIENT_BUTTON =
  "border-0 bg-linear-to-r from-accent-500 via-violet-500 to-coral-500 text-white shadow-[0_12px_26px_-12px_rgb(124_58_237/0.8)] hover:-translate-y-0.5 hover:from-accent-500 hover:via-violet-500 hover:to-coral-500 hover:opacity-95 hover:shadow-[0_16px_30px_-12px_rgb(124_58_237/0.9)]";

export function availabilityPill(profile: PublicCreatorProfile, onCover = false) {
  if (profile.availability === "BUSY" && profile.availableFrom) {
    return {
      label: heroCopy.bookedTill(format(new Date(`${profile.availableFrom}T00:00:00`), "d MMM")),
      className: "bg-warning-soft text-warning-soft-foreground",
      icon: <CalendarClock className="size-3.5" aria-hidden="true" />,
    };
  }
  if (profile.availability === "NOT_AVAILABLE") {
    return {
      label: heroCopy.notAvailable,
      className: onCover
        ? "bg-muted text-text-secondary lg:bg-white/15 lg:text-white/80"
        : "bg-muted text-text-secondary",
      icon: <CircleDot className="size-3.5" aria-hidden="true" />,
    };
  }
  return {
    label: heroCopy.openToWork,
    className: onCover
      ? "bg-success-soft text-success-soft-foreground lg:bg-emerald-400/20 lg:text-emerald-200"
      : "bg-success-soft text-success-soft-foreground",
    icon: (
      <span className="relative flex size-2" aria-hidden="true">
        <span className="absolute inset-0 animate-ping rounded-full bg-current opacity-60 motion-reduce:hidden" />
        <span className="relative size-2 rounded-full bg-current" />
      </span>
    ),
  };
}

function statItems(profile: PublicCreatorProfile) {
  const { stats, settings } = profile;
  const items: { label: string; value: string; icon: ReactNode; tone: string }[] = [];
  if (settings.showFollowerCounts) {
    items.push({
      label: heroCopy.stats.followers,
      value: formatFollowers(stats.totalFollowers),
      icon: <UsersRound className="size-4.5" aria-hidden="true" />,
      tone: "bg-accent-500/12 text-accent-600 dark:text-accent-300",
    });
  }
  items.push(
    {
      label: heroCopy.stats.projects,
      value: String(stats.projectsCompleted),
      icon: <Briefcase className="size-4.5" aria-hidden="true" />,
      tone: "bg-pink-500/12 text-pink-600 dark:text-pink-300",
    },
    {
      label: heroCopy.stats.clients,
      value: String(stats.clients),
      icon: <Building2 className="size-4.5" aria-hidden="true" />,
      tone: "bg-emerald-500/12 text-emerald-600 dark:text-emerald-300",
    },
    {
      label: heroCopy.stats.connections,
      value: String(stats.connections),
      icon: <Users className="size-4.5" aria-hidden="true" />,
      tone: "bg-sky-500/12 text-sky-600 dark:text-sky-300",
    },
  );
  if (stats.rating) {
    items.push({
      label: heroCopy.stats.rating,
      value: `${stats.rating.average.toFixed(1)}★`,
      icon: <Star className="size-4.5" aria-hidden="true" />,
      tone: "bg-amber-500/15 text-amber-600 dark:text-amber-300",
    });
  }
  return items;
}

/** Small brand-coloured glyphs for the two big platforms; a letter for the rest. */
export function PlatformGlyph({ platform }: { platform: string }) {
  if (platform === "INSTAGRAM") {
    return (
      <svg viewBox="0 0 24 24" className="size-3.5 text-[#e1306c]" aria-hidden="true">
        <rect
          x="3"
          y="3"
          width="18"
          height="18"
          rx="5"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
        />
        <circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" strokeWidth="2.2" />
        <circle cx="17.5" cy="6.5" r="1.3" fill="currentColor" />
      </svg>
    );
  }
  if (platform === "YOUTUBE") {
    return (
      <svg viewBox="0 0 24 24" className="size-3.5 text-[#ff0000]" aria-hidden="true">
        <rect x="2" y="5" width="20" height="14" rx="4" fill="currentColor" />
        <path d="M10 9l5 3-5 3z" fill="#fff" />
      </svg>
    );
  }
  return (
    <span className="text-[10px] font-bold" aria-hidden="true">
      {platform.slice(0, 1)}
    </span>
  );
}
