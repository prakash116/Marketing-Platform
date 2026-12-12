"use client";

import { formatFollowers, type PublicCreatorProfile } from "@aurevia/shared";
import { format } from "date-fns";
import { BadgeCheck, CalendarClock, CircleDot, MapPin, Pencil, UserPlus } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";

import { MessageButton } from "@/components/chat/message-button";
import { Button } from "@/components/ui/button";
import { env } from "@/config/env";
import { useSession } from "@/hooks/use-session";
import { ApiError } from "@/lib/api/client";
import { useRequestConnection } from "@/lib/api/creator-search";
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
 * Cover with a gradient, the avatar ring overlapping it, name/headline/location/languages, the
 * availability pill, a stats strip and viewer-aware actions:
 *   logged out → Hire/Connect/Message go to /login?next=…
 *   business   → Hire opens the invite dialog
 *   creator    → Connect/Message
 *   the owner  → "Edit portfolio"
 */
export function PortfolioHero({ profile, roleHint }: PortfolioHeroProps) {
  const { user, hydrated } = useSession();
  const [hireOpen, setHireOpen] = useState(false);

  // Before the session settles, trust the cookie hint so a signed-in viewer never sees "Log in".
  const role = hydrated ? (user?.activeRole ?? null) : roleHint;
  // The server fetch has no bearer token, so the API's isSelf is only true for client-side
  // refetches; match the signed-in creator's username as well so the owner sees "Edit".
  const isSelf =
    profile.viewer.isSelf || (hydrated && user?.profiles.creator?.username === profile.username);
  const loginNext = `/login?next=${encodeURIComponent(`/c/${profile.username}`)}` as Route;

  const availability = availabilityPill(profile);
  const stats = statItems(profile);

  return (
    <header className="relative isolate">
      {/* Cover: 16:5 on desktop, 16:9 on phones, with a gradient so the avatar ring and text read. */}
      <div className="relative aspect-video w-full overflow-hidden bg-primary-soft sm:aspect-[16/5]">
        {profile.coverUrl ? (
          <Image
            src={profile.coverUrl}
            alt={heroCopy.coverAlt}
            fill
            priority
            unoptimized={unoptimized}
            sizes="100vw"
            className="object-cover"
          />
        ) : (
          <div
            aria-hidden="true"
            className="size-full bg-linear-to-br from-primary/60 via-primary/30 to-accent/40"
          />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-linear-to-t from-background via-background/40 to-transparent"
        />
      </div>

      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        {/* Avatar ring overlaps the cover and is never clipped: the row is relative, not the cover. */}
        <div className="-mt-14 flex flex-col gap-5 sm:-mt-16 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex items-end gap-4">
            <div className="relative size-28 shrink-0 overflow-hidden rounded-full bg-card ring-4 ring-background sm:size-32">
              {profile.avatarUrl ? (
                <Image
                  src={profile.avatarUrl}
                  alt={heroCopy.avatarAlt(profile.displayName)}
                  fill
                  priority
                  unoptimized={unoptimized}
                  sizes="128px"
                  className="object-cover"
                />
              ) : (
                <span className="flex size-full items-center justify-center bg-primary font-display text-4xl font-bold text-primary-foreground">
                  {profile.displayName.slice(0, 1)}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:pb-2">
            <ShareMenu url={profile.portfolioUrl} text={shareCopy.text(profile.displayName)} />
            {isSelf ? (
              <Button asChild>
                <Link href="/creator/portfolio">
                  <Pencil aria-hidden="true" /> {heroCopy.editPortfolio}
                </Link>
              </Button>
            ) : role === null ? (
              <>
                <Button variant="secondary" asChild>
                  <Link href={loginNext} prefetch={false}>
                    <UserPlus aria-hidden="true" /> {heroCopy.connect}
                  </Link>
                </Button>
                <Button asChild>
                  <Link href={loginNext} prefetch={false}>
                    {heroCopy.hireMe}
                  </Link>
                </Button>
              </>
            ) : (
              <>
                <ConnectButton
                  status={profile.viewer.connectionStatus}
                  creatorId={profile.inviteId}
                  name={profile.displayName}
                />
                {role === "BUSINESS" ? (
                  <>
                    <MessageButton
                      target={{ creatorId: profile.inviteId }}
                      canMessage={profile.viewer.canMessage}
                      ariaLabel={heroCopy.messageNamed(profile.displayName)}
                    />
                    <Button onClick={() => setHireOpen(true)}>{heroCopy.hireMe}</Button>
                  </>
                ) : null}
              </>
            )}
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-3">
          <div>
            <h1 className="flex flex-wrap items-center gap-2 font-display text-[28px] leading-9 font-bold text-foreground sm:text-[34px] sm:leading-10">
              {profile.displayName}
              {profile.isVerified ? (
                <span
                  className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-2.5 py-1 text-[12px] font-semibold text-primary-soft-foreground"
                  title={heroCopy.verified}
                >
                  <BadgeCheck className="size-4" aria-hidden="true" />
                  {heroCopy.verified}
                </span>
              ) : null}
            </h1>
            {profile.headline ? (
              <p className="mt-1 text-[16px] leading-6 text-text-secondary sm:text-[17px]">
                {profile.headline}
              </p>
            ) : null}
          </div>

          <ul className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[13px] text-text-secondary">
            <li className="text-muted-foreground">@{profile.username}</li>
            {profile.city ? (
              <li className="inline-flex items-center gap-1">
                <MapPin className="size-3.5" aria-hidden="true" />
                {profile.city.name}, {profile.city.state}
              </li>
            ) : null}
            {profile.languages.length ? (
              <li>{profile.languages.map((l) => l.label).join(" · ")}</li>
            ) : null}
            <li>
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-semibold",
                  availability.className,
                )}
              >
                {availability.icon}
                {availability.label}
              </span>
            </li>
          </ul>

          <dl className="mt-2 grid grid-cols-3 gap-3 sm:grid-cols-5">
            {stats.map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl border border-border bg-card px-3 py-3 text-center sm:px-4"
              >
                <dd className="font-display text-[20px] leading-7 font-bold text-foreground tabular-nums sm:text-[22px]">
                  {stat.value}
                </dd>
                <dt className="mt-0.5 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                  {stat.label}
                </dt>
              </div>
            ))}
          </dl>
        </div>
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

function ConnectButton({
  status,
  creatorId,
  name,
}: {
  status: PublicCreatorProfile["viewer"]["connectionStatus"];
  creatorId: string;
  name: string;
}) {
  const connect = useRequestConnection();
  const [sent, setSent] = useState(false);
  if (status === "accepted") {
    return (
      <Button variant="secondary" disabled>
        <BadgeCheck aria-hidden="true" /> {heroCopy.connected}
      </Button>
    );
  }
  if (status === "pending" || sent) {
    return (
      <Button variant="secondary" disabled>
        {heroCopy.requestSent}
      </Button>
    );
  }
  if (status === "blocked") return null;
  return (
    <Button
      variant="secondary"
      loading={connect.isPending}
      onClick={() =>
        connect.mutate(
          { creatorId },
          {
            onSuccess: () => {
              setSent(true);
              toast.success(heroCopy.connectSent(name));
            },
            // 409 already connected / pending: the API message says which.
            onError: (error) =>
              toast.error(error instanceof ApiError ? error.message : heroCopy.connectFailed),
          },
        )
      }
    >
      <UserPlus aria-hidden="true" /> {heroCopy.connect}
    </Button>
  );
}

function availabilityPill(profile: PublicCreatorProfile) {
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
      className: "bg-muted text-text-secondary",
      icon: <CircleDot className="size-3.5" aria-hidden="true" />,
    };
  }
  return {
    label: heroCopy.openToWork,
    className: "bg-success-soft text-success-soft-foreground",
    icon: <CircleDot className="size-3.5" aria-hidden="true" />,
  };
}

function statItems(profile: PublicCreatorProfile) {
  const { stats, settings } = profile;
  const items: { label: string; value: string }[] = [];
  if (settings.showFollowerCounts) {
    items.push({ label: heroCopy.stats.followers, value: formatFollowers(stats.totalFollowers) });
  }
  items.push(
    { label: heroCopy.stats.projects, value: String(stats.projectsCompleted) },
    { label: heroCopy.stats.clients, value: String(stats.clients) },
    { label: heroCopy.stats.connections, value: String(stats.connections) },
  );
  if (stats.rating) {
    items.push({ label: heroCopy.stats.rating, value: `${stats.rating.average.toFixed(1)}★` });
  }
  return items;
}
