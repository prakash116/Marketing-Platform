"use client";

import { useState } from "react";

import type { HeroSlide } from "@/types/site";

import { HeroBackdrop } from "./hero-backdrop";
import { HeroCarousel } from "./hero-carousel";

/** The hero's backdrop follows the carousel's slide, so both share this state. */
export function HeroSection({ slides }: { slides: HeroSlide[] }) {
  const [active, setActive] = useState(0);
  return (
    <section
      aria-labelledby="hero-title"
      className="relative isolate overflow-hidden px-4 pt-24 pb-14 lg:px-8 lg:pt-32 lg:pb-20"
    >
      <HeroBackdrop active={active} />
      <div className="mx-auto max-w-320">
        {/* The page's one h1 is the brand tagline (also the <title>); each slide has its own h2. */}
        <h1 id="hero-title" className="sr-only">
          Turn local potential into lasting business growth
        </h1>
        <HeroCarousel slides={slides} onActiveChange={setActive} />
      </div>
    </section>
  );
}
