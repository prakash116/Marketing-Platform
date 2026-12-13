"use client";

import {
  BadgeCheck,
  Briefcase,
  Globe,
  LayoutGrid,
  MapPin,
  MessageSquare,
  Pencil,
  Star,
  UserPlus,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { MessageButton } from "@/components/chat/message-button";
import { ConnectButton } from "@/components/connections/connect-button";
import { ShareMenu } from "@/components/portfolio/share-menu";
import { Button } from "@/components/ui/button";
import { env } from "@/config/env";
import { SOCIAL_KEYS, socialHref, socialLabel, websiteLabel } from "@/lib/social-links";

import { businessPageCopy as copy } from "./copy";
import { BUSINESS_SECTION_IDS } from "./section-model";
import { useBusinessViewer } from "./use-business-viewer";

import type { PublicBusinessProfile } from "@aurevia/shared";

const unoptimized = env.NEXT_PUBLIC_APP_ENV === "development";

export interface BusinessHeroProps {
  profile: PublicBusinessProfile;
  /** `aurevia_role` cookie from the server: pre-renders the right buttons before hydration. */
  roleHint: string | null;
}

/**
 * Cover (8:3, the shape the media pipeline crops to), the logo tile overlapping it, name with the
 * verified badge and account type, tagline, place/category, website and socials, a stats strip
 * and viewer-aware actions:
 *   owner      → Edit profile
 *   logged out → Connect / Message go to /login?next=…
 *   creator    → Connect, Message (unlocked by an application or connection), View open jobs
 *   business   → Connect
 * Share is always there.
 */
export function BusinessHero({ profile, roleHint }: BusinessHeroProps) {
  const { role, viewer, loginNext } = useBusinessViewer(profile, roleHint);
  const pageUrl = `${env.NEXT_PUBLIC_APP_URL}/b/${profile.slug}`;
  const showJobsLink = profile.sections.openJobs && profile.openJobs.length > 0;
  const socials = SOCIAL_KEYS.flatMap((key) => {
    const raw = profile.socials[key];
    const href = socialHref(key, raw);
    return raw && href ? [{ key, href, label: socialLabel(raw) }] : [];
  });
  const stats = statItems(profile);

  return (
    <header className="relative isolate">
      <div className="relative aspect-[8/3] max-h-[420px] w-full overflow-hidden bg-primary-soft">
        {profile.coverUrl ? (
          <Image
            src={profile.coverUrl}
            alt={copy.coverAlt}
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
          className="absolute inset-0 bg-linear-to-t from-background via-background/30 to-transparent"
        />
      </div>

      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <div className="-mt-12 flex flex-col gap-5 sm:-mt-16 sm:flex-row sm:items-end sm:justify-between">
          <div className="relative size-24 shrink-0 overflow-hidden rounded-3xl bg-card ring-4 ring-background sm:size-32">
            {profile.logoUrl ? (
              <Image
                src={profile.logoUrl}
                alt={copy.logoAlt(profile.businessName)}
                fill
                priority
                unoptimized={unoptimized}
                sizes="128px"
                className="object-cover"
              />
            ) : (
              <span className="flex size-full items-center justify-center bg-primary font-display text-4xl font-bold text-primary-foreground">
                {profile.businessName.slice(0, 1)}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:pb-2">
            <ShareMenu url={pageUrl} text={copy.sharedText(profile.businessName)} />
            {role === "self" ? (
              <Button asChild>
                <Link href="/business/profile">
                  <Pencil aria-hidden="true" /> {copy.actions.editProfile}
                </Link>
              </Button>
            ) : role === "anonymous" ? (
              <>
                <Button variant="secondary" asChild>
                  <Link href={loginNext} prefetch={false}>
                    <UserPlus aria-hidden="true" /> {copy.actions.connect}
                  </Link>
                </Button>
                <Button variant="secondary" asChild>
                  <Link href={loginNext} prefetch={false}>
                    <MessageSquare aria-hidden="true" /> {copy.actions.message}
                  </Link>
                </Button>
              </>
            ) : (
              <>
                <ConnectButton
                  target={{ businessId: profile.id }}
                  status={viewer.connectionStatus}
                  name={profile.businessName}
                />
                {role === "creator" ? (
                  <MessageButton
                    target={{ businessId: profile.id }}
                    canMessage={viewer.canMessage}
                    lockedHint={copy.actions.messageLocked}
                    ariaLabel={copy.actions.messageNamed(profile.businessName)}
                  />
                ) : null}
              </>
            )}
            {showJobsLink && role !== "self" && role !== "business" ? (
              <Button asChild>
                <a href={`#${BUSINESS_SECTION_IDS.openJobs}`}>
                  <Briefcase aria-hidden="true" /> {copy.actions.viewJobs}
                </a>
              </Button>
            ) : null}
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-3">
          <div>
            <h1 className="flex flex-wrap items-center gap-2 font-display text-[28px] leading-9 font-bold text-foreground sm:text-[34px] sm:leading-10">
              {profile.businessName}
              {profile.isVerified ? (
                <span
                  className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-2.5 py-1 text-[12px] font-semibold text-primary-soft-foreground"
                  title={copy.verified}
                >
                  <BadgeCheck className="size-4" aria-hidden="true" />
                  {copy.verified}
                </span>
              ) : null}
              <span className="rounded-full border border-border px-2.5 py-1 text-[12px] font-semibold text-text-secondary">
                {profile.accountTypeLabel}
              </span>
            </h1>
            {profile.tagline ? (
              <p className="mt-1 text-[16px] leading-6 text-text-secondary sm:text-[17px]">
                {profile.tagline}
              </p>
            ) : null}
          </div>

          <ul className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[13px] text-text-secondary">
            {profile.city ? (
              <li className="inline-flex items-center gap-1">
                <MapPin className="size-3.5" aria-hidden="true" />
                {profile.city.name}, {profile.city.state}
              </li>
            ) : null}
            {profile.category ? (
              <li className="inline-flex items-center gap-1">
                <LayoutGrid className="size-3.5" aria-hidden="true" />
                {profile.category}
              </li>
            ) : null}
            {profile.website ? (
              <li>
                <a
                  href={profile.website}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  className="inline-flex items-center gap-1 rounded font-medium text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  <Globe className="size-3.5" aria-hidden="true" />
                  {websiteLabel(profile.website)}
                </a>
              </li>
            ) : null}
          </ul>

          {socials.length ? (
            <ul className="flex flex-wrap gap-2">
              {socials.map((social) => (
                <li key={social.key}>
                  <a
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    aria-label={`${copy.socials[social.key]}: ${social.label}`}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border bg-card px-3 text-[12px] font-semibold text-text-secondary transition-colors hover:border-primary hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    {copy.socials[social.key]}
                    <span className="font-normal text-muted-foreground">{social.label}</span>
                  </a>
                </li>
              ))}
            </ul>
          ) : null}

          {stats.length ? (
            <dl
              aria-label={copy.stats.label}
              className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6"
            >
              {stats.map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-2xl border border-border bg-card px-3 py-3 text-center sm:px-4"
                >
                  <dd className="inline-flex items-center gap-1 font-display text-[20px] leading-7 font-bold text-foreground tabular-nums sm:text-[22px]">
                    {stat.icon}
                    {stat.value}
                  </dd>
                  <dt className="mt-0.5 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                    {stat.label}
                  </dt>
                </div>
              ))}
            </dl>
          ) : null}
        </div>
      </div>
    </header>
  );
}

function statItems(profile: PublicBusinessProfile) {
  const items: { label: string; value: string; icon?: React.ReactNode }[] = [];
  if (profile.sections.stats) {
    items.push(
      { label: copy.stats.jobsPosted, value: String(profile.stats.jobsPosted) },
      { label: copy.stats.creatorsHired, value: String(profile.stats.creatorsHired) },
    );
  }
  const rating = profile.stats.rating;
  items.push({
    label: rating ? copy.stats.reviews(rating.count) : copy.stats.rating,
    value: rating ? rating.average.toFixed(1) : copy.stats.noRating,
    icon: rating ? (
      <Star className="size-4 fill-warning text-warning" aria-hidden="true" />
    ) : undefined,
  });
  if (profile.sections.connections) {
    items.push({ label: copy.stats.connections, value: String(profile.connections) });
  }
  if (profile.foundedYear) {
    items.push({ label: copy.stats.founded, value: String(profile.foundedYear) });
  }
  if (profile.teamSizeLabel) {
    items.push({ label: copy.stats.team, value: profile.teamSizeLabel });
  }
  return items;
}
