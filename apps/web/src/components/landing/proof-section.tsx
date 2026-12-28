import { formatISTDate } from "@aurevia/shared";
import {
  ArrowRight,
  BadgeCheck,
  Briefcase,
  Building2,
  Check,
  Quote,
  ShieldCheck,
  Star,
  Users,
  type LucideIcon,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { landingCopy } from "@/app/(marketing)/copy";
import { Reveal } from "@/components/motion/reveal";
import { env } from "@/config/env";
import { getFeaturedCreators, getFeaturedReviews, getPublicStats } from "@/lib/api/landing";
import { cn } from "@/lib/utils";

import { AccentTitle } from "./accent-title";
import { CountUp } from "./count-up";

import type { CreatorSearchCard, FeaturedReview, PublicStats } from "@aurevia/shared";

const copy = landingCopy.proof;
const unoptimized = env.NEXT_PUBLIC_APP_ENV === "development";
const STACK = 3;
/** Tilt per card in the stack, top card last. */
const TILTS = ["-rotate-3", "rotate-2", "-rotate-1"] as const;

function ReviewCard({ review, className }: { review: FeaturedReview; className?: string }) {
  return (
    <figure
      className={cn(
        "relative w-full overflow-hidden rounded-2xl border border-white/70 bg-card/90 p-5 shadow-[0_24px_50px_-24px_rgb(49_46_129/0.45)] backdrop-blur-md transition-[transform,box-shadow] duration-400 ease-expo hover:rotate-0 hover:shadow-[0_30px_60px_-24px_rgb(99_102_241/0.5)] dark:border-white/10",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-1 bg-linear-to-r from-accent-500 via-[#c084fc] to-coral-500"
      />
      <Quote
        aria-hidden="true"
        className="absolute top-4 right-4 size-10 fill-accent-100 text-accent-100 dark:fill-white/5 dark:text-white/5"
      />
      <div
        role="img"
        aria-label={copy.rating(review.rating)}
        className="flex items-center gap-0.5 text-[#f5a524]"
      >
        {Array.from({ length: 5 }, (_, index) => (
          <Star
            key={index}
            className={cn("size-4", index < review.rating ? "fill-current" : "opacity-30")}
            aria-hidden="true"
          />
        ))}
      </div>
      <blockquote className="mt-3 text-[15px] leading-6 text-foreground">
        “{review.text}”
      </blockquote>
      <figcaption className="mt-4 flex items-center gap-3 text-[13px]">
        <span className="relative inline-flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary-soft font-display text-[14px] font-bold text-primary-soft-foreground shadow-md ring-2 ring-white dark:ring-white/20">
          {review.creator.avatarUrl ? (
            <Image
              src={review.creator.avatarUrl}
              alt=""
              fill
              sizes="36px"
              unoptimized={unoptimized}
              className="object-cover"
            />
          ) : (
            review.creator.name.slice(0, 1)
          )}
        </span>
        <span className="min-w-0">
          <span className="block truncate font-semibold text-foreground">
            {copy.reviewOf(review.creator.name, review.business.name)}
          </span>
        </span>
      </figcaption>
    </figure>
  );
}

/** Count tiles (never money). A tile still at zero is left out. */
function statTiles(stats: PublicStats) {
  const tiles: {
    key: string;
    value: number;
    label: string;
    icon: LucideIcon;
    tint: string;
    grad: string;
  }[] = [
    {
      key: "creators",
      value: stats.creators,
      label: copy.tiles.creators,
      icon: Users,
      tint: "bg-[#e4f1ff] text-[#2b7de9] dark:bg-[#2b7de9]/15 dark:text-[#7db6ff]",
      grad: "from-[#2b7de9] to-[#6366f1]",
    },
    {
      key: "jobsPosted",
      value: stats.jobsPosted,
      label: copy.tiles.jobsPosted,
      icon: Briefcase,
      tint: "bg-[#ffede4] text-[#e8603f] dark:bg-[#e8603f]/15 dark:text-[#ff9a80]",
      grad: "from-[#e8603f] to-[#f59e0b]",
    },
    {
      key: "businesses",
      value: stats.businesses,
      label: copy.tiles.businesses,
      icon: Building2,
      tint: "bg-[#e3f7ee] text-[#119c66] dark:bg-[#119c66]/15 dark:text-[#5ad6a3]",
      grad: "from-[#119c66] to-[#14b8a6]",
    },
  ];
  return tiles.filter((tile) => tile.value > 0);
}

/** Positions of the collage photos, as a loose mosaic. */
const COLLAGE = [
  "col-span-2 row-span-2 rotate-[-3deg]",
  "rotate-[4deg]",
  "rotate-[-2deg]",
  "rotate-[3deg]",
  "rotate-[-4deg]",
] as const;

/**
 * Shown in place of the review stack when no review may be shown yet: real featured creators
 * as a tilted photo mosaic with floating badges. No prices.
 */
function CreatorCollage({ creators }: { creators: CreatorSearchCard[] }) {
  return (
    <div className="relative mx-auto w-full max-w-md" role="list" aria-label={copy.collageLabel}>
      <div className="grid grid-cols-3 grid-rows-3 gap-3">
        {creators.slice(0, COLLAGE.length).map((creator, index) => (
          <div
            key={creator.id}
            role="listitem"
            className={cn(
              "group/photo relative aspect-square overflow-hidden rounded-2xl bg-accent-100 shadow-[0_18px_40px_-18px_rgb(49_46_129/0.5)] ring-4 ring-white transition-transform duration-500 ease-expo hover:z-10 hover:scale-105 hover:rotate-0 dark:ring-white/10",
              COLLAGE[index],
            )}
          >
            {creator.avatarUrl ? (
              <Image
                src={creator.avatarUrl}
                alt={creator.displayName ?? ""}
                fill
                sizes="(min-width: 1024px) 240px, 33vw"
                unoptimized={unoptimized}
                className="object-cover"
              />
            ) : null}
            {index === 0 ? (
              <span className="absolute inset-x-2 bottom-2 flex items-center gap-1.5 rounded-xl bg-white/85 px-2.5 py-1.5 text-[12px] font-semibold text-accent-900 backdrop-blur-md">
                <span className="truncate">{creator.displayName}</span>
                {creator.isVerified ? (
                  <BadgeCheck
                    className="size-3.5 shrink-0 fill-[#3b82f6] text-white"
                    aria-hidden="true"
                  />
                ) : null}
              </span>
            ) : null}
          </div>
        ))}
      </div>
      <span
        aria-hidden="true"
        className="absolute -top-4 -right-2 inline-flex items-center gap-1.5 rounded-pill bg-white px-3 py-1.5 text-[12px] font-bold text-[#0d8354] shadow-[0_12px_30px_-12px_rgb(15_23_42/0.4)] motion-safe:animate-blob-drift sm:-right-6"
      >
        <BadgeCheck className="size-4 fill-[#0d8354] text-white" />
        {copy.badges.verified}
      </span>
      <span
        aria-hidden="true"
        className="absolute bottom-[30%] -left-3 inline-flex items-center gap-1.5 rounded-pill bg-white px-3 py-1.5 text-[12px] font-bold text-[#b45309] shadow-[0_12px_30px_-12px_rgb(15_23_42/0.4)] sm:-left-8"
      >
        <span className="flex">
          {Array.from({ length: 5 }, (_, i) => (
            <Star key={i} className="size-3 fill-[#f5a524] text-[#f5a524]" />
          ))}
        </span>
        {copy.badges.rated}
      </span>
      <span
        aria-hidden="true"
        className="absolute -right-2 -bottom-4 inline-flex items-center gap-1.5 rounded-pill bg-accent-900 px-3 py-1.5 text-[12px] font-bold text-white shadow-[0_12px_30px_-12px_rgb(15_23_42/0.6)] sm:-right-4"
      >
        <ShieldCheck className="size-4 text-[#5eead4]" />
        {copy.badges.safe}
      </span>
    </div>
  );
}

/**
 * Social proof: a tilted stack of real consented five-star reviews (or, until there are any,
 * a mosaic of real featured creators) beside the copy, three guarantees and live count tiles.
 * Money is never shown. Each part hides when its call fails; the section hides when nothing
 * answered.
 */
export async function ProofSection() {
  const [reviews, stats, creators] = await Promise.all([
    getFeaturedReviews(STACK),
    getPublicStats(),
    getFeaturedCreators(COLLAGE.length),
  ]);
  const tiles = stats ? statTiles(stats) : [];
  const hasReviews = Boolean(reviews?.length);
  const hasCollage = !hasReviews && Boolean(creators?.length);
  if (!hasReviews && !tiles.length && !hasCollage) return null;
  const twoCol = hasReviews || hasCollage;
  return (
    <section
      aria-labelledby="proof-title"
      className="mx-auto max-w-400 px-4 pt-20 lg:w-[92%] lg:px-0 lg:pt-28"
    >
      <div
        className={cn(
          "relative isolate grid items-center gap-12 overflow-hidden rounded-3xl px-4 py-12 ring-1 ring-accent-900/5 sm:px-8 lg:gap-16 lg:px-14 lg:py-16 dark:ring-white/10",
          twoCol && "lg:grid-cols-2",
        )}
      >
        {/* Backdrop: peach-to-lavender wash, glows, rings behind the visual, dots, grain. */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute inset-0 bg-linear-to-br from-[#fff1ea] via-[#fdf4ff] to-[#eef0ff] dark:from-[#2a1d1f] dark:via-[#1e1a2e] dark:to-[#1b1d38]" />
          <div className="absolute top-1/4 -left-24 size-96 rounded-full bg-[#fdba74]/35 blur-3xl motion-safe:animate-blob-drift dark:bg-[#f97316]/15" />
          <div className="absolute -right-20 -bottom-24 size-[26rem] rounded-full bg-[#c4b5fd]/45 blur-3xl motion-safe:animate-blob-drift-slow dark:bg-[#8b5cf6]/20" />
          <div
            className={cn(
              "absolute top-1/2 hidden -translate-y-1/2 lg:block",
              twoCol ? "left-3/4" : "left-1/2",
            )}
          >
            {[300, 440, 580].map((size) => (
              <span
                key={size}
                className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-coral-500/15 dark:border-white/[0.06]"
                style={{ width: size, height: size }}
              />
            ))}
          </div>
          <div className="absolute inset-0 bg-dot-grid mask-[radial-gradient(ellipse_at_80%_20%,black_5%,transparent_50%)] text-[#9a3412]/[0.1] dark:text-white/[0.08]" />
          <div className="absolute inset-0 bg-noise opacity-[0.2] mix-blend-soft-light" />
          <div className="absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-white to-transparent dark:via-white/20" />
        </div>

        <Reveal
          className={cn(!twoCol && "mx-auto flex max-w-2xl flex-col items-center text-center")}
        >
          <p className="inline-flex items-center gap-2 rounded-pill border border-white/80 bg-white/70 px-3 py-1 text-[12px] font-bold tracking-wider text-[#c2410c] uppercase shadow-sm backdrop-blur-sm dark:border-white/10 dark:bg-white/5 dark:text-[#fdba74]">
            <Star aria-hidden="true" className="size-3.5 fill-[#f5a524] text-[#f5a524]" />
            {copy.eyebrow}
          </p>
          <h2
            id="proof-title"
            className="mt-3 font-display text-[32px] leading-10 font-extrabold tracking-[-0.02em] text-foreground sm:text-[40px] sm:leading-12"
          >
            <AccentTitle text={copy.title} accent={copy.accent} />
          </h2>
          <p className="mt-4 max-w-lg text-[16px] leading-7 text-text-secondary">{copy.subtitle}</p>
          <ul className="mt-6 flex flex-col gap-3 text-left">
            {copy.points.map((point) => (
              <li
                key={point}
                className="flex items-start gap-3 text-[15px] leading-6 text-foreground/85"
              >
                <span
                  aria-hidden="true"
                  className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-linear-to-br from-[#f59e0b] to-coral-500 text-white shadow-sm"
                >
                  <Check className="size-3" />
                </span>
                {point}
              </li>
            ))}
          </ul>
          {tiles.length ? (
            <dl
              className={cn(
                "mt-8 grid w-full gap-3 text-left",
                tiles.length === 1
                  ? "grid-cols-1"
                  : tiles.length === 2
                    ? "grid-cols-2"
                    : "grid-cols-3",
              )}
            >
              {tiles.map((tile) => (
                <div
                  key={tile.key}
                  className="group/tile relative overflow-hidden rounded-2xl border border-white/80 bg-white/70 p-4 shadow-sm backdrop-blur-sm transition-transform duration-300 hover:-translate-y-1 dark:border-white/10 dark:bg-white/5"
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "grid size-8 place-items-center rounded-lg transition-transform duration-300 group-hover/tile:scale-110",
                      tile.tint,
                    )}
                  >
                    <tile.icon className="size-4" />
                  </span>
                  <dd
                    className={cn(
                      "mt-2 bg-linear-to-r bg-clip-text font-display text-[28px] leading-9 font-extrabold tracking-[-0.02em] text-transparent tabular-nums",
                      tile.grad,
                    )}
                  >
                    <CountUp value={tile.value} format="count" className="inline-block" />
                  </dd>
                  <dt className="text-[12px] font-semibold text-text-secondary">{tile.label}</dt>
                </div>
              ))}
            </dl>
          ) : null}
          {tiles.length && stats?.asOf ? (
            <p className="mt-3 text-[12px] text-muted-foreground">
              {copy.updated(formatISTDate(stats.asOf))}
            </p>
          ) : null}
          <Link
            href="/creators"
            className="group/cta mt-8 inline-flex h-12 items-center gap-1.5 rounded-pill bg-linear-to-r from-accent-600 via-accent-500 to-coral-500 px-6 text-[15px] font-semibold text-white shadow-[0_10px_24px_-10px_rgb(99_102_241/0.7)] transition-[transform,box-shadow] duration-250 ease-expo hover:-translate-y-0.5 hover:shadow-[0_14px_30px_-10px_rgb(255_122_89/0.6)] focus-visible:ring-2 focus-visible:ring-accent-600 focus-visible:ring-offset-2 focus-visible:outline-none"
          >
            {copy.cta}
            <ArrowRight
              className="size-4 transition-transform duration-200 group-hover/cta:translate-x-0.5"
              aria-hidden="true"
            />
          </Link>
        </Reveal>

        {hasReviews && reviews ? (
          <Reveal
            group
            step={0.12}
            className={cn(
              "relative mx-auto flex w-full max-w-md flex-col gap-4",
              reviews.length > 1 && "lg:block lg:min-h-[420px]",
            )}
            aria-label={copy.stackLabel}
            role="list"
          >
            {reviews.map((review, index) => (
              <Reveal
                key={review.id}
                variant="scale"
                role="listitem"
                className={cn(
                  reviews.length > 1 && "lg:absolute lg:inset-x-0",
                  TILTS[index % TILTS.length],
                  index === 0 && "lg:top-0",
                  index === 1 && "lg:top-28 lg:left-8",
                  index === 2 && "lg:top-56 lg:-left-6",
                )}
              >
                <ReviewCard review={review} />
              </Reveal>
            ))}
          </Reveal>
        ) : hasCollage && creators ? (
          <Reveal variant="scale">
            <CreatorCollage creators={creators} />
          </Reveal>
        ) : null}
      </div>
    </section>
  );
}
