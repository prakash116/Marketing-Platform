import { ArrowRight, MessageCircle } from "lucide-react";
import Link from "next/link";

import { landingCopy } from "@/app/(marketing)/copy";
import { Reveal } from "@/components/motion/reveal";
import { authLinks } from "@/components/site-header/nav-config";
import { env } from "@/config/env";
import { scaleInUp } from "@/lib/motion";

const copy = landingCopy.finalCta;

/** `https://wa.me/<number>?text=` for the configured business number, or null when unset. */
export function whatsappHref(number = env.NEXT_PUBLIC_WHATSAPP_NUMBER): string | null {
  if (!number) return null;
  return `https://wa.me/${number}?${new URLSearchParams({ text: copy.whatsappMessage })}`;
}

/** Brand-gradient band before the footer: Start free, plus WhatsApp when a number is set. */
export function FinalCta() {
  const whatsapp = whatsappHref();
  return (
    <section aria-labelledby="final-cta-title" className="px-4 pt-20 lg:px-8 lg:pt-28">
      <Reveal
        variants={scaleInUp}
        className="relative mx-auto max-w-300 overflow-hidden rounded-3xl bg-brand px-6 py-14 text-center text-white sm:px-10 lg:py-20"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-dot-grid [mask-image:radial-gradient(60%_60%_at_50%_50%,black,transparent)] opacity-20"
        />
        <div className="relative">
          <h2
            id="final-cta-title"
            className="mx-auto max-w-2xl font-display text-[32px] leading-10 font-extrabold tracking-[-0.02em] text-balance sm:text-[44px] sm:leading-[52px]"
          >
            {copy.title}
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-[16px] leading-7 text-white/85 sm:text-[18px]">
            {copy.subtitle}
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href={authLinks.signup}
              className="inline-flex h-12 items-center gap-1.5 rounded-pill bg-white px-6 text-[15px] font-semibold text-accent-800 transition-[transform,box-shadow] duration-250 ease-expo hover:-translate-y-0.5 hover:shadow-card-hover focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-accent-600 focus-visible:outline-none"
            >
              {copy.primary}
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            {whatsapp ? (
              <a
                href={whatsapp}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-12 items-center gap-2 rounded-pill border border-white/40 bg-white/10 px-6 text-[15px] font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
              >
                <MessageCircle className="size-4" aria-hidden="true" />
                {copy.whatsapp}
              </a>
            ) : (
              <Link
                href="/creators"
                className="inline-flex h-12 items-center gap-2 rounded-pill border border-white/40 bg-white/10 px-6 text-[15px] font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
              >
                {copy.browse}
              </Link>
            )}
          </div>
        </div>
      </Reveal>
    </section>
  );
}
