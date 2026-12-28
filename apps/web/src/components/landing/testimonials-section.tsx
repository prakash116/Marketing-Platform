import { MessageCircleHeart, Quote, Star } from "lucide-react";
import Image from "next/image";

import { landingCopy } from "@/app/(marketing)/copy";
import { Reveal } from "@/components/motion/reveal";
import { env } from "@/config/env";
import { getTestimonials } from "@/lib/api/landing";
import { cn } from "@/lib/utils";

import { AccentTitle } from "./accent-title";

import type { Testimonial } from "@aurevia/shared";

const copy = landingCopy.testimonials;
const unoptimized = env.NEXT_PUBLIC_APP_ENV === "development";
const MAX = 6;

/** Accent per card, cycled: top bar, quote mark, avatar ring and hover frame. */
const TONES = [
  {
    bar: "from-[#818cf8] to-[#6366f1]",
    quote: "text-[#6366f1]",
    ring: "ring-[#c7d2fe]",
    frame: "hover:border-[#a5b4fc]",
  },
  {
    bar: "from-[#f472b6] to-[#d63a74]",
    quote: "text-[#d63a74]",
    ring: "ring-[#fbcfe8]",
    frame: "hover:border-[#f9a8d4]",
  },
  {
    bar: "from-[#34d399] to-[#119c66]",
    quote: "text-[#119c66]",
    ring: "ring-[#a7f3d0]",
    frame: "hover:border-[#6ee7b7]",
  },
  {
    bar: "from-[#fb923c] to-[#e8603f]",
    quote: "text-[#e8603f]",
    ring: "ring-[#fed7aa]",
    frame: "hover:border-[#fdba74]",
  },
  {
    bar: "from-[#60a5fa] to-[#2b7de9]",
    quote: "text-[#2b7de9]",
    ring: "ring-[#bfdbfe]",
    frame: "hover:border-[#93c5fd]",
  },
  {
    bar: "from-[#a78bfa] to-[#7c3aed]",
    quote: "text-[#7c3aed]",
    ring: "ring-[#ddd6fe]",
    frame: "hover:border-[#c4b5fd]",
  },
] as const;

function TestimonialCard({ item, index }: { item: Testimonial; index: number }) {
  const tone = TONES[index % TONES.length] ?? TONES[0];
  return (
    <figure
      className={cn(
        "group/t relative flex h-full flex-col overflow-hidden rounded-3xl border border-white/80 bg-white/80 p-6 shadow-[0_20px_44px_-26px_rgb(49_46_129/0.4)] backdrop-blur-md transition-[transform,box-shadow,border-color] duration-300 ease-expo hover:-translate-y-1.5 hover:shadow-[0_28px_56px_-26px_rgb(99_102_241/0.45)] sm:p-7 dark:border-white/10 dark:bg-white/5",
        tone.frame,
      )}
    >
      <span
        aria-hidden="true"
        className={cn("absolute inset-x-0 top-0 h-1 bg-linear-to-r", tone.bar)}
      />
      <Quote
        aria-hidden="true"
        className={cn(
          "absolute -top-2 right-4 size-20 fill-current opacity-[0.08] transition-transform duration-500 group-hover/t:-rotate-12",
          tone.quote,
        )}
      />
      {item.isSample ? (
        <span className="absolute top-4 left-6 rounded-pill border border-border/70 bg-muted/80 px-2 py-0.5 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase sm:left-7">
          {copy.sampleBadge}
        </span>
      ) : null}
      <div
        role="img"
        aria-label={copy.rating(item.rating)}
        className={cn(
          "flex w-fit items-center gap-0.5 rounded-pill bg-[#fff7e6] px-2 py-1 text-[#f5a524] dark:bg-[#f5a524]/10",
          item.isSample && "mt-6",
        )}
      >
        {Array.from({ length: 5 }, (_, index) => (
          <Star
            key={index}
            className={cn("size-3.5", index < item.rating ? "fill-current" : "opacity-30")}
            aria-hidden="true"
          />
        ))}
      </div>
      <blockquote className="relative mt-5 flex-1 text-[16px] leading-7 text-foreground/90">
        “{item.quote}”
      </blockquote>
      <figcaption className="mt-6 flex items-center gap-3 border-t border-border/60 pt-5">
        <span
          className={cn(
            "relative inline-flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary-soft font-display text-[16px] font-bold text-primary-soft-foreground ring-4",
            tone.ring,
          )}
        >
          {item.avatarUrl ? (
            <Image
              src={item.avatarUrl}
              alt=""
              fill
              sizes="44px"
              unoptimized={unoptimized}
              className="object-cover"
            />
          ) : (
            item.name.slice(0, 1)
          )}
        </span>
        <span className="min-w-0 text-[13px]">
          <span className="block truncate text-[15px] font-semibold text-foreground">
            {item.name}
          </span>
          <span className="block truncate text-muted-foreground">
            {copy.byline(item.role, item.business, item.city)}
          </span>
        </span>
      </figcaption>
    </figure>
  );
}

/**
 * Published testimonials from `GET /public/testimonials`: a snap-scrolling row on phones,
 * a three-up grid from `lg`. Hidden when there are none or the API is down.
 */
export async function TestimonialsSection() {
  const items = (await getTestimonials())?.slice(0, MAX);
  if (!items?.length) return null;
  return (
    <section
      aria-labelledby="testimonials-title"
      className="mx-auto max-w-400 px-4 pt-20 lg:w-[92%] lg:px-0 lg:pt-28"
    >
      <div className="relative isolate overflow-hidden rounded-3xl px-4 py-12 ring-1 ring-accent-900/5 sm:px-8 lg:px-12 lg:py-16 dark:ring-white/10">
        {/* Backdrop: lavender-to-mint wash, glows, dots, grain and soft quote marks. */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute inset-0 bg-linear-to-b from-[#f3f1ff] via-[#fdf6fb] to-[#effaf5] dark:from-[#1b1d38] dark:via-[#1e1a2e] dark:to-[#12241f]" />
          <div className="absolute -top-32 left-1/4 size-[28rem] rounded-full bg-[#c4b5fd]/40 blur-3xl motion-safe:animate-blob-drift dark:bg-[#8b5cf6]/20" />
          <div className="absolute -right-24 -bottom-32 size-96 rounded-full bg-[#86efac]/35 blur-3xl motion-safe:animate-blob-drift-slow dark:bg-[#10b981]/15" />
          <div className="absolute -bottom-24 -left-16 size-80 rounded-full bg-[#fbcfe8]/45 blur-3xl dark:bg-[#ec4899]/10" />
          <div className="absolute inset-0 bg-dot-grid mask-[linear-gradient(to_bottom,black,transparent_40%)] text-accent-900/[0.08] dark:text-white/[0.08]" />
          <div className="absolute inset-0 bg-noise opacity-[0.2] mix-blend-soft-light" />
          <Quote className="absolute top-10 left-8 size-28 rotate-180 fill-accent-200/40 text-transparent dark:fill-white/[0.03]" />
          <Quote className="absolute top-14 right-10 size-20 fill-coral-400/20 text-transparent dark:fill-white/[0.03]" />
          <div className="absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-white to-transparent dark:via-white/20" />
        </div>
        <Reveal className="mx-auto max-w-2xl text-center">
          <p className="inline-flex items-center gap-2 rounded-pill border border-white/80 bg-white/70 px-3 py-1 text-[12px] font-bold tracking-wider text-accent-700 uppercase shadow-sm backdrop-blur-sm dark:border-white/10 dark:bg-white/5 dark:text-accent-300">
            <MessageCircleHeart aria-hidden="true" className="size-3.5 text-coral-500" />
            {copy.eyebrow}
          </p>
          <h2
            id="testimonials-title"
            className="mt-4 font-display text-[32px] leading-10 font-extrabold tracking-[-0.02em] text-foreground sm:text-[40px] sm:leading-12"
          >
            <AccentTitle text={copy.title} accent={copy.accent} />
          </h2>
        </Reveal>
        <Reveal
          group
          step={0.08}
          role="list"
          aria-label={copy.listLabel}
          // The row scrolls sideways on phones and holds nothing focusable, so it needs its own tab stop.
          tabIndex={0}
          className="-mx-4 mt-10 flex snap-x snap-mandatory [scrollbar-width:none] gap-4 overflow-x-auto rounded-2xl px-4 pt-1 pb-2 focus-visible:ring-2 focus-visible:ring-accent-600 focus-visible:outline-none sm:-mx-8 sm:px-8 lg:mx-0 lg:grid lg:grid-cols-3 lg:overflow-visible lg:px-0 [&::-webkit-scrollbar]:hidden"
        >
          {items.map((item, index) => (
            <Reveal
              key={item.id}
              role="listitem"
              className="w-[85vw] max-w-sm shrink-0 snap-start lg:w-auto lg:max-w-none"
            >
              <TestimonialCard item={item} index={index} />
            </Reveal>
          ))}
        </Reveal>
        {items.some((item) => item.isSample) ? (
          <Reveal>
            <p className="mx-auto mt-6 max-w-2xl text-center text-[13px] leading-5 text-muted-foreground">
              {copy.sampleNote}
            </p>
          </Reveal>
        ) : null}
      </div>
    </section>
  );
}
