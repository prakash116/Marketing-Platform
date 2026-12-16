import { ArrowRight, Star } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { landingCopy } from "@/app/(marketing)/copy";
import { Reveal } from "@/components/motion/reveal";
import { env } from "@/config/env";
import { getFeaturedReviews, getPublicStats } from "@/lib/api/landing";
import { fadeUp, scaleInUp, stagger } from "@/lib/motion";
import { cn } from "@/lib/utils";

import { CountUp } from "./count-up";

import type { FeaturedReview } from "@aurevia/shared";

const copy = landingCopy.proof;
const unoptimized = env.NEXT_PUBLIC_APP_ENV === "development";
const STACK = 3;
/** Tilt per card in the stack, top card last. */
const TILTS = ["-rotate-3", "rotate-2", "-rotate-1"] as const;

function ReviewCard({ review, className }: { review: FeaturedReview; className?: string }) {
  return (
    <figure
      className={cn(
        "w-full rounded-2xl border border-border bg-card p-5 shadow-float transition-transform duration-400 ease-expo hover:rotate-0",
        className,
      )}
    >
      <div
        role="img"
        aria-label={copy.rating(review.rating)}
        className="flex items-center gap-0.5 text-coral-500"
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
        <span className="relative inline-flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary-soft font-display text-[14px] font-bold text-primary-soft-foreground">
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

/**
 * Social proof: a tilted stack of real consented five-star reviews beside two live tiles
 * (creators ready to hire, ₹ paid out). Reviews and tiles each hide when their call fails;
 * the section hides when neither answered.
 */
export async function ProofSection() {
  const [reviews, stats] = await Promise.all([getFeaturedReviews(STACK), getPublicStats()]);
  if (!reviews?.length && !stats) return null;
  return (
    <section
      aria-labelledby="proof-title"
      className="mx-auto max-w-300 px-4 pt-20 lg:px-8 lg:pt-28"
    >
      <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
        {reviews?.length ? (
          <Reveal
            variants={stagger(0.12)}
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
                variants={scaleInUp}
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
        ) : null}
        <Reveal variants={fadeUp}>
          <p className="text-[13px] font-semibold tracking-wide text-accent-600 uppercase">
            {copy.eyebrow}
          </p>
          <h2
            id="proof-title"
            className="mt-3 font-display text-[32px] leading-10 font-extrabold tracking-[-0.02em] text-foreground sm:text-[40px] sm:leading-12"
          >
            {copy.title}
          </h2>
          <p className="mt-4 max-w-lg text-[16px] leading-7 text-text-secondary">{copy.subtitle}</p>
          {stats ? (
            <dl className="mt-8 grid grid-cols-2 gap-4">
              <div className="rounded-2xl bg-tint-sky p-5">
                <dd className="font-display text-[32px] leading-10 font-extrabold tracking-[-0.02em] text-foreground tabular-nums">
                  <CountUp value={stats.creators} format="count" className="inline-block" />
                </dd>
                <dt className="mt-1 text-[13px] font-medium text-text-secondary">
                  {copy.tiles.creators}
                </dt>
              </div>
              <div className="rounded-2xl bg-tint-peach p-5">
                <dd className="font-display text-[32px] leading-10 font-extrabold tracking-[-0.02em] text-foreground tabular-nums">
                  <CountUp value={stats.paidOutPaise} format="inr" className="inline-block" />
                </dd>
                <dt className="mt-1 text-[13px] font-medium text-text-secondary">
                  {copy.tiles.paidOut}
                </dt>
              </div>
            </dl>
          ) : null}
          <Link
            href="/creators"
            className="mt-8 inline-flex h-12 items-center gap-1.5 rounded-pill bg-foreground px-6 text-[15px] font-semibold text-background transition-[transform,box-shadow] duration-250 ease-expo hover:-translate-y-0.5 hover:shadow-card-hover focus-visible:ring-2 focus-visible:ring-accent-600 focus-visible:ring-offset-2 focus-visible:outline-none"
          >
            {copy.cta}
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </Reveal>
      </div>
    </section>
  );
}
