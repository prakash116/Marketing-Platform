import { ArrowRight, CheckCircle2, MessageCircle, Rocket, Sparkles, Star } from "lucide-react";
import Link from "next/link";

import { landingCopy } from "@/app/(marketing)/copy";
import { Reveal } from "@/components/motion/reveal";
import { authLinks } from "@/components/site-header/nav-config";
import { env } from "@/config/env";

import { AccentTitle } from "./accent-title";

const copy = landingCopy.finalCta;

/** `https://wa.me/<number>?text=` for the configured business number, or null when unset. */
export function whatsappHref(number = env.NEXT_PUBLIC_WHATSAPP_NUMBER): string | null {
  if (!number) return null;
  return `https://wa.me/${number}?${new URLSearchParams({ text: copy.whatsappMessage })}`;
}

/**
 * Textured brand-gradient band before the footer: eyebrow, headline, Start free plus WhatsApp
 * (or Browse creators) and three assurances.
 */
export function FinalCta() {
  const whatsapp = whatsappHref();
  return (
    <section aria-labelledby="final-cta-title" className="px-4 pt-20 lg:px-0 lg:pt-28">
      <Reveal
        variant="scale"
        className="relative isolate mx-auto max-w-400 overflow-hidden rounded-3xl px-6 py-16 text-center text-white shadow-[0_40px_80px_-40px_rgb(99_102_241/0.7)] sm:px-10 lg:w-[92%] lg:py-24"
      >
        {/* Backdrop: indigo-violet-coral wash, glows, rings, dot grid, light beams, grain. */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute inset-0 bg-linear-to-br from-[#4338ca] via-[#7c3aed] to-[#f97362]" />
          <div className="absolute -top-32 -left-24 size-[28rem] rounded-full bg-[#818cf8]/60 blur-3xl motion-safe:animate-blob-drift" />
          <div className="absolute -right-24 -bottom-40 size-[30rem] rounded-full bg-[#fdba74]/50 blur-3xl motion-safe:animate-blob-drift-slow" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
            {[360, 560, 760, 960].map((size) => (
              <span
                key={size}
                className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/15"
                style={{ width: size, height: size }}
              />
            ))}
          </div>
          <div className="absolute inset-0 bg-dot-grid mask-[radial-gradient(60%_60%_at_50%_50%,black,transparent)] text-white/25" />
          <div className="absolute inset-0 bg-[linear-gradient(115deg,transparent_30%,rgb(255_255_255/0.12)_42%,transparent_54%)]" />
          <div className="absolute inset-0 bg-noise opacity-[0.25] mix-blend-soft-light" />
          <div className="absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-white/60 to-transparent" />
          <Sparkles className="absolute top-10 left-[12%] size-6 text-white/50 motion-safe:animate-pulse" />
          <Sparkles className="absolute right-[14%] bottom-12 size-5 text-white/40 motion-safe:animate-pulse" />
          <Star className="absolute top-16 right-[20%] size-4 fill-white/40 text-white/40" />
        </div>
        <div className="relative">
          <p className="mx-auto mb-5 inline-flex items-center gap-2 rounded-pill border border-white/25 bg-white/15 px-3 py-1 text-[12px] font-bold tracking-wider uppercase backdrop-blur-sm">
            <Rocket aria-hidden="true" className="size-3.5 text-[#fde68a]" />
            {copy.eyebrow}
          </p>
          <h2
            id="final-cta-title"
            className="mx-auto max-w-2xl font-display text-[32px] leading-10 font-extrabold tracking-[-0.02em] text-balance sm:text-[44px] sm:leading-[52px]"
          >
            <AccentTitle text={copy.title} accent={copy.accent} tone="light" />
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-[16px] leading-7 text-white/85 sm:text-[18px]">
            {copy.subtitle}
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href={authLinks.signup}
              className="group/cta inline-flex h-13 items-center gap-2 rounded-pill bg-white px-7 text-[15px] font-bold text-accent-800 shadow-[0_14px_30px_-10px_rgb(30_27_75/0.6)] transition-[transform,box-shadow] duration-250 ease-expo hover:-translate-y-0.5 hover:shadow-[0_20px_40px_-12px_rgb(30_27_75/0.7)] focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-accent-600 focus-visible:outline-none"
            >
              {copy.primary}
              <ArrowRight
                className="size-4 transition-transform duration-200 group-hover/cta:translate-x-1"
                aria-hidden="true"
              />
            </Link>
            {whatsapp ? (
              <a
                href={whatsapp}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-13 items-center gap-2 rounded-pill border border-white/40 bg-white/10 px-7 text-[15px] font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
              >
                <MessageCircle className="size-4" aria-hidden="true" />
                {copy.whatsapp}
              </a>
            ) : (
              <Link
                href="/creators"
                className="inline-flex h-13 items-center gap-2 rounded-pill border border-white/40 bg-white/10 px-7 text-[15px] font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
              >
                {copy.browse}
              </Link>
            )}
          </div>
          <ul className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[13px] font-medium text-white/85">
            {copy.assurances.map((item) => (
              <li key={item} className="inline-flex items-center gap-1.5">
                <CheckCircle2 aria-hidden="true" className="size-4 text-[#86efac]" />
                {item}
              </li>
            ))}
          </ul>
        </div>
      </Reveal>
    </section>
  );
}
