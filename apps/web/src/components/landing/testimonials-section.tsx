import { Star } from "lucide-react";
import Image from "next/image";

import { landingCopy } from "@/app/(marketing)/copy";
import { Reveal } from "@/components/motion/reveal";
import { env } from "@/config/env";
import { getTestimonials } from "@/lib/api/landing";
import { cn } from "@/lib/utils";

import type { Testimonial } from "@aurevia/shared";

const copy = landingCopy.testimonials;
const unoptimized = env.NEXT_PUBLIC_APP_ENV === "development";
const MAX = 6;

function TestimonialCard({ item }: { item: Testimonial }) {
  return (
    <figure className="flex h-full flex-col rounded-2xl border border-border bg-card p-6 shadow-card">
      <div
        role="img"
        aria-label={copy.rating(item.rating)}
        className="flex items-center gap-0.5 text-coral-500"
      >
        {Array.from({ length: 5 }, (_, index) => (
          <Star
            key={index}
            className={cn("size-4", index < item.rating ? "fill-current" : "opacity-30")}
            aria-hidden="true"
          />
        ))}
      </div>
      <blockquote className="mt-4 flex-1 text-[16px] leading-7 text-foreground">
        “{item.quote}”
      </blockquote>
      <figcaption className="mt-6 flex items-center gap-3">
        <span className="relative inline-flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary-soft font-display text-[16px] font-bold text-primary-soft-foreground">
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
      className="mx-auto max-w-300 px-4 pt-20 lg:px-8 lg:pt-28"
    >
      <Reveal className="mx-auto max-w-2xl text-center">
        <p className="text-[13px] font-semibold tracking-wide text-accent-600 uppercase dark:text-accent-300">
          {copy.eyebrow}
        </p>
        <h2
          id="testimonials-title"
          className="mt-3 font-display text-[32px] leading-10 font-extrabold tracking-[-0.02em] text-foreground sm:text-[40px] sm:leading-12"
        >
          {copy.title}
        </h2>
      </Reveal>
      <Reveal
        group
        step={0.08}
        role="list"
        aria-label={copy.listLabel}
        // The row scrolls sideways on phones and holds nothing focusable, so it needs its own tab stop.
        tabIndex={0}
        className="-mx-4 mt-10 flex snap-x snap-mandatory [scrollbar-width:none] gap-4 overflow-x-auto rounded-2xl px-4 pb-2 focus-visible:ring-2 focus-visible:ring-accent-600 focus-visible:outline-none lg:mx-0 lg:grid lg:grid-cols-3 lg:overflow-visible lg:px-0 [&::-webkit-scrollbar]:hidden"
      >
        {items.map((item) => (
          <Reveal
            key={item.id}
            role="listitem"
            className="w-[85vw] max-w-sm shrink-0 snap-start lg:w-auto lg:max-w-none"
          >
            <TestimonialCard item={item} />
          </Reveal>
        ))}
      </Reveal>
    </section>
  );
}
