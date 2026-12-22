"use client";

import { formatFollowers, formatINR, type PublicCreatorListItem } from "@aurevia/shared";
import { ArrowRight, BadgeCheck, Layers, MapPin, Tag, UsersRound } from "lucide-react";
import { m, useInView, type Variants } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { type ReactNode, useRef, useSyncExternalStore } from "react";

import { EASE_OUT_SOFT } from "@/components/motion/fade-in";
import { env } from "@/config/env";
import { cn } from "@/lib/utils";

/*
 * A creator in the public directory. Server HTML is fully visible (no hidden initial
 * state), so the list shows even before JavaScript loads; once hydrated, cards still
 * below the fold rise into view one by one as the grid scrolls. On hover the card lifts, a gradient frame lights up, the cover zooms, the avatar
 * tilts and the CTA fills with the brand gradient. Every motion is a transform or
 * opacity change, and MotionProvider's reducedMotion="user" turns them off when asked.
 * The whole card is one link (a stretched link on the name).
 */

const unoptimized = env.NEXT_PUBLIC_APP_ENV === "development";

const PLATFORM_LABELS: Record<string, string> = {
  INSTAGRAM: "Instagram",
  YOUTUBE: "YouTube",
  FACEBOOK: "Facebook",
  MOJ: "Moj",
  JOSH: "Josh",
  LINKEDIN: "LinkedIn",
  X: "X",
  SNAPCHAT: "Snapchat",
  OTHER: "Other",
};
const platformLabel = (platform: string) => PLATFORM_LABELS[platform] ?? platform;

/** Cover washes for creators without a cover photo, picked by username so they stay stable. */
const COVERS = [
  "from-[#6366f1] via-[#8b5cf6] to-[#f472b6]",
  "from-[#0ea5e9] via-[#6366f1] to-[#a855f7]",
  "from-[#f97316] via-[#f43f5e] to-[#a855f7]",
  "from-[#10b981] via-[#06b6d4] to-[#6366f1]",
  "from-[#f59e0b] via-[#f97316] to-[#ec4899]",
];
const TAG_TONES = [
  "bg-accent-50 text-accent-700 dark:bg-accent-500/15 dark:text-accent-200",
  "bg-pink-50 text-pink-700 dark:bg-pink-500/15 dark:text-pink-200",
  "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-200",
];

const subscribeNoop = () => () => {};

function hash(text: string) {
  let value = 0;
  for (const char of text) value = (value * 31 + char.charCodeAt(0)) >>> 0;
  return value;
}

const card: Variants = {
  hidden: { opacity: 0, y: 28 },
  show: (index: number) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.55, ease: EASE_OUT_SOFT, delay: (index % 3) * 0.08 },
  }),
  hover: { y: -6, transition: { type: "spring", stiffness: 320, damping: 24 } },
};
const frame: Variants = { hidden: { opacity: 0 }, show: { opacity: 0 }, hover: { opacity: 1 } };
const cover: Variants = { hidden: { scale: 1 }, show: { scale: 1 }, hover: { scale: 1.08 } };
const avatar: Variants = {
  hidden: { rotate: 0, scale: 1 },
  show: { rotate: 0, scale: 1 },
  hover: { rotate: -6, scale: 1.06, transition: { type: "spring", stiffness: 300, damping: 14 } },
};
const fill: Variants = { hidden: { x: "-101%" }, show: { x: "-101%" }, hover: { x: "0%" } };
const arrow: Variants = { hidden: { x: 0 }, show: { x: 0 }, hover: { x: 4 } };

export function DirectoryCard({
  creator,
  index,
}: {
  creator: PublicCreatorListItem;
  index: number;
}) {
  const href = `/c/${creator.username}`;
  const seed = hash(creator.username);
  const tags = [...new Set([...creator.types, ...creator.categories])].slice(0, 3);
  const platforms = creator.platforms.map(platformLabel).join(", ");
  const ref = useRef<HTMLElement>(null);
  const hydrated = useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false,
  );
  const inView = useInView(ref, { once: true, amount: 0.2 });

  return (
    <m.article
      ref={ref}
      custom={index}
      variants={card}
      initial={false}
      animate={hydrated && !inView ? "hidden" : "show"}
      whileHover="hover"
      className="group relative rounded-[1.75rem] bg-border/70 p-px shadow-[0_1px_2px_rgb(15_23_42/0.04)] transition-shadow duration-300 hover:shadow-[0_28px_50px_-24px_rgb(79_70_229/0.45)] dark:bg-white/10"
    >
      {/* Gradient frame that lights up on hover. */}
      <m.span
        variants={frame}
        aria-hidden="true"
        className="absolute inset-0 rounded-[1.75rem] bg-linear-to-br from-accent-500 via-violet-500 to-coral-500"
      />

      <div className="relative flex h-full flex-col overflow-hidden rounded-[calc(1.75rem-1px)] bg-card">
        {/* Cover */}
        <div className="relative aspect-[16/9] overflow-hidden">
          <m.div
            variants={cover}
            transition={{ duration: 0.6, ease: EASE_OUT_SOFT }}
            className="absolute inset-0"
          >
            {creator.coverUrl ? (
              <Image
                src={creator.coverUrl}
                alt=""
                fill
                unoptimized={unoptimized}
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                className="object-cover"
              />
            ) : (
              <div
                aria-hidden="true"
                className={cn("absolute inset-0 bg-linear-to-br", COVERS[seed % COVERS.length])}
              >
                <div className="absolute inset-0 bg-[radial-gradient(rgb(255_255_255/0.35)_1px,transparent_1px)] [mask-image:linear-gradient(to_bottom_left,black,transparent_70%)] bg-size-[16px_16px] opacity-60" />
                <div className="absolute -right-10 -bottom-16 size-52 rounded-full border-[28px] border-white/15" />
                <span className="absolute top-2 left-5 font-serif-accent text-[96px] leading-none font-semibold text-white/20 italic">
                  {creator.displayName.slice(0, 1)}
                </span>
              </div>
            )}
          </m.div>
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-linear-to-t from-slate-950/60 via-slate-950/5 to-transparent"
          />

          {creator.platforms.length ? (
            <ul className="absolute top-3 right-3 flex -space-x-1.5" aria-hidden="true">
              {creator.platforms.slice(0, 4).map((platform) => (
                <li
                  key={platform}
                  title={platformLabel(platform)}
                  className="flex size-8 items-center justify-center rounded-full bg-white/85 text-slate-800 shadow-sm ring-2 ring-white/60 backdrop-blur"
                >
                  <PlatformGlyph platform={platform} />
                </li>
              ))}
            </ul>
          ) : null}

          {creator.city ? (
            <span className="absolute right-3 bottom-3 inline-flex items-center gap-1 rounded-pill bg-slate-950/45 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur">
              <MapPin className="size-3.5" aria-hidden="true" />
              {creator.city}
            </span>
          ) : null}
        </div>

        <div className="relative flex flex-1 flex-col px-5 pb-5">
          {/* Avatar with a gradient ring, overlapping the cover. */}
          <div className="-mt-10 flex items-end justify-between gap-3">
            <m.div
              variants={avatar}
              className="relative size-20 shrink-0 rounded-full bg-linear-to-br from-accent-500 via-violet-500 to-coral-500 p-[3px] shadow-lg"
            >
              <div className="relative size-full overflow-hidden rounded-full bg-card ring-[3px] ring-card">
                {creator.avatarUrl ? (
                  <Image
                    src={creator.avatarUrl}
                    alt=""
                    fill
                    unoptimized={unoptimized}
                    sizes="80px"
                    className="object-cover"
                  />
                ) : (
                  <span
                    aria-hidden="true"
                    className="flex size-full items-center justify-center bg-linear-to-br from-accent-500 to-coral-500 font-display text-3xl font-bold text-white"
                  >
                    {creator.displayName.slice(0, 1)}
                  </span>
                )}
              </div>
            </m.div>
            {creator.isVerified ? (
              <span className="mb-1 inline-flex items-center gap-1 rounded-pill bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-700 ring-1 ring-sky-200 dark:bg-sky-500/15 dark:text-sky-200 dark:ring-sky-500/30">
                <BadgeCheck className="size-3.5" aria-hidden="true" /> Verified
              </span>
            ) : null}
          </div>

          <h3 className="mt-3 font-display text-xl leading-tight font-bold text-foreground">
            <Link
              href={href}
              className="after:absolute after:inset-0 after:z-10 after:rounded-[1.75rem] focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-ring"
            >
              {creator.displayName}
            </Link>
          </h3>
          <p className="mt-0.5 text-sm text-muted-foreground">@{creator.username}</p>

          <p className="mt-3 line-clamp-2 min-h-10 text-sm leading-5 text-text-secondary">
            {creator.bio ?? "Explore this creator's work, audience, and collaborations."}
          </p>

          {tags.length ? (
            <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="Niches">
              {tags.map((tag, position) => (
                <li
                  key={tag}
                  className={cn(
                    "rounded-pill px-2.5 py-1 text-xs font-semibold",
                    TAG_TONES[position % TAG_TONES.length],
                  )}
                >
                  {tag}
                </li>
              ))}
            </ul>
          ) : null}

          <dl className="mt-5 mb-5 grid grid-cols-3 gap-2">
            <Stat
              icon={<UsersRound className="size-3.5" aria-hidden="true" />}
              tone="bg-accent-500/12 text-accent-600 dark:text-accent-300"
              label="Reach"
              value={formatFollowers(creator.totalFollowers)}
            />
            <Stat
              icon={<Layers className="size-3.5" aria-hidden="true" />}
              tone="bg-pink-500/12 text-pink-600 dark:text-pink-300"
              label="Platforms"
              value={
                <>
                  {creator.platforms.length}
                  {platforms ? <span className="sr-only">: {platforms}</span> : null}
                </>
              }
            />
            <Stat
              icon={<Tag className="size-3.5" aria-hidden="true" />}
              tone="bg-amber-500/15 text-amber-600 dark:text-amber-300"
              label="From"
              value={
                creator.startingPricePaise === null
                  ? "Ask"
                  : formatINR(creator.startingPricePaise).replace(/\.00$/, "")
              }
            />
          </dl>

          <span
            aria-hidden="true"
            className="relative mt-auto inline-flex min-h-11 items-center justify-center gap-2 overflow-hidden rounded-xl bg-foreground px-4 text-sm font-semibold text-background"
          >
            <m.span
              variants={fill}
              transition={{ duration: 0.35, ease: EASE_OUT_SOFT }}
              className="absolute inset-0 bg-linear-to-r from-accent-500 via-violet-500 to-coral-500"
            />
            <span className="relative">View profile</span>
            <m.span variants={arrow} className="relative">
              <ArrowRight className="size-4" />
            </m.span>
          </span>
        </div>
      </div>
    </m.article>
  );
}

function Stat({
  icon,
  tone,
  label,
  value,
}: {
  icon: ReactNode;
  tone: string;
  label: string;
  value: ReactNode;
}) {
  return (
    <div className="min-w-0 rounded-2xl border border-border bg-background/60 px-2.5 py-2.5">
      <dt className="flex items-center gap-1.5 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
        <span className={cn("flex size-5 items-center justify-center rounded-md", tone)}>
          {icon}
        </span>
        {label}
      </dt>
      <dd className="mt-1 truncate font-display text-base font-bold text-foreground tabular-nums">
        {value}
      </dd>
    </div>
  );
}

function PlatformGlyph({ platform }: { platform: string }) {
  if (platform === "INSTAGRAM") {
    return (
      <svg viewBox="0 0 24 24" className="size-4 text-[#e1306c]">
        <rect
          x="3"
          y="3"
          width="18"
          height="18"
          rx="5"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        />
        <circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" strokeWidth="2" />
        <circle cx="17.5" cy="6.5" r="1.2" fill="currentColor" />
      </svg>
    );
  }
  if (platform === "YOUTUBE") {
    return (
      <svg viewBox="0 0 24 24" className="size-4 text-[#ff0000]">
        <rect x="2" y="5" width="20" height="14" rx="4" fill="currentColor" />
        <path d="M10 9l5 3-5 3z" fill="#fff" />
      </svg>
    );
  }
  return <span className="text-[11px] font-bold">{platformLabel(platform).slice(0, 1)}</span>;
}
