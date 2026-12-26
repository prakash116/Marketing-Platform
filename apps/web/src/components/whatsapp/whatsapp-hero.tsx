import { ArrowRight, Check, MessageCircle } from "lucide-react";
import Link from "next/link";

import { AccentTitle } from "@/components/landing/accent-title";
import { authLinks } from "@/components/site-header/nav-config";

import { ChatPreview } from "./chat-preview";
import { whatsappCopy } from "./copy";
import { PhoneFrame } from "./phone-frame";

const copy = whatsappCopy.hero;

/**
 * Top of /features/whatsapp: a deep ink panel with a phone in it.
 *
 * Not the indigo gradient the other feature pages open with — this product
 * happens inside a customer's phone at 11:40 pm, and the hero should look it.
 *
 * `?ref=` on the sign-up link records which CTA sent the visitor.
 */
export function WhatsappHero() {
  return (
    <section className="relative px-4 lg:px-0">
      <div className="relative isolate mx-auto max-w-400 overflow-hidden rounded-b-3xl text-white lg:w-[92%] lg:rounded-3xl">
        <Backdrop />

        <div className="relative grid gap-12 px-5 pt-12 pb-14 sm:px-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-center lg:gap-16 lg:px-14 lg:pt-16 lg:pb-16">
          <div className="max-w-2xl">
            <span className="inline-flex h-8 items-center gap-2 rounded-pill border border-emerald-300/25 bg-emerald-400/10 px-3.5 text-[11px] font-bold tracking-[0.14em] text-emerald-200 uppercase backdrop-blur-sm">
              <MessageCircle className="size-3.5" aria-hidden="true" />
              {copy.eyebrow}
            </span>

            <h1 className="mt-5 font-display text-[40px] leading-[1.02] font-extrabold tracking-[-0.03em] text-balance sm:text-[54px] lg:text-[60px]">
              <AccentTitle text={copy.title} accent={copy.accent} tone="light" />
            </h1>
            <p className="mt-6 max-w-xl text-[16px] leading-7 text-white/75 sm:text-[18px] sm:leading-8">
              {copy.intro}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href={`${authLinks.signup}?ref=whatsapp`}
                className="group inline-flex h-12 items-center gap-2 rounded-pill bg-linear-to-r from-emerald-400 to-teal-400 px-6 text-[15px] font-semibold text-emerald-950 shadow-[0_16px_30px_-14px_rgb(16_185_129/0.9)] transition hover:-translate-y-px hover:brightness-105 focus-visible:ring-2 focus-visible:ring-white/80 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0b1a16] focus-visible:outline-none"
              >
                {copy.primary}
                <ArrowRight
                  className="size-4 transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
              <a
                href="#whatsapp-automate-title"
                className="inline-flex h-12 items-center gap-2 rounded-pill border border-white/25 bg-white/10 px-6 text-[15px] font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-white/80 focus-visible:outline-none"
              >
                {copy.secondary}
              </a>
            </div>

            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2">
              {copy.pills.map((pill) => (
                <li
                  key={pill}
                  className="inline-flex items-center gap-2 text-[13.5px] font-medium text-white/70"
                >
                  <Check className="size-4 text-emerald-300" aria-hidden="true" />
                  {pill}
                </li>
              ))}
            </ul>
          </div>

          <PhoneFrame>
            <ChatPreview />
          </PhoneFrame>
        </div>
      </div>
    </section>
  );
}

function Backdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <div className="absolute inset-0 bg-linear-to-br from-[#06130f] via-[#0d2a21] via-55% to-[#10402f]" />
      <div className="absolute -top-32 right-[22%] size-[420px] rounded-full bg-emerald-400/20 blur-3xl motion-safe:animate-blob-drift" />
      <div className="absolute -bottom-40 -left-20 size-[420px] rounded-full bg-teal-400/15 blur-3xl motion-safe:animate-blob-drift-slow" />
      {/* a faint wall of message bubbles, as texture */}
      <div className="absolute inset-0 bg-[radial-gradient(rgb(255_255_255/0.25)_1px,transparent_1px)] [mask-image:linear-gradient(to_bottom_right,black,transparent_65%)] bg-size-[26px_26px] opacity-25" />
      <div className="absolute inset-0 bg-noise opacity-[0.16] mix-blend-overlay" />
    </div>
  );
}
