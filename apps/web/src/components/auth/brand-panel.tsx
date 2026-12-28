import { CircleCheck, KeyRound, Smartphone, Sparkles } from "lucide-react";
import Image from "next/image";

import { Logo } from "@/components/brand/logo";

import { brandPanel } from "./copy";

export type AuthVariant = "login" | "signup";

const steps = [
  { icon: Smartphone, label: "Your number" },
  { icon: KeyRound, label: "6-digit code" },
  { icon: Sparkles, label: "You're in" },
];

/**
 * Left half of the auth screens, desktop (≥1024px) only. Purely decorative: a dark-to-violet
 * textured panel (matching the landing hero), the three-step login path and a photograph
 * (the shop owner on login, a creator at work on sign-up).
 * No figures, no testimonials: nothing here promises a result.
 */
export function BrandPanel({ variant }: { variant: AuthVariant }) {
  const photo = brandPanel.photo[variant];
  return (
    <aside className="relative isolate hidden overflow-hidden text-white lg:flex lg:w-[46%] lg:shrink-0 lg:flex-col lg:px-12 lg:py-10 xl:px-16">
      <Backdrop />

      <Logo
        size={32}
        className="relative"
        markClassName="bg-white text-primary"
        wordmarkClassName="text-white"
      />

      <div className="relative mt-14 max-w-md animate-fade-up">
        <span className="inline-flex h-7 items-center gap-1.5 rounded-pill border border-white/20 bg-white/10 px-3 text-[11px] font-bold tracking-[0.14em] text-white/90 uppercase backdrop-blur-sm">
          <Sparkles className="size-3 text-[#ffb39c]" aria-hidden="true" />
          {variant === "login" ? "Welcome back" : "Free to start"}
        </span>
        {variant === "login" ? (
          <>
            <h2 className="mt-4 font-display text-[42px] leading-[1.08] font-extrabold tracking-[-0.02em] text-balance">
              Grow your business
              <span className="block bg-linear-to-r from-[#c7d2fe] via-[#f9a8d4] to-[#fdba74] bg-clip-text font-serif-accent font-semibold tracking-normal text-transparent italic">
                from one simple app
              </span>
            </h2>
            <p className="mt-3 text-[15px] leading-6 text-white/75">
              WhatsApp, posts, ads and creators, all in one place.
            </p>
          </>
        ) : (
          <>
            <h2 className="mt-4 font-display text-[42px] leading-[1.08] font-extrabold tracking-[-0.02em]">
              Start free in
              <span className="block bg-linear-to-r from-[#c7d2fe] via-[#f9a8d4] to-[#fdba74] bg-clip-text font-serif-accent font-semibold tracking-normal text-transparent italic">
                60 seconds
              </span>
            </h2>
            <ul className="mt-4 space-y-2 text-[15px] text-white/85">
              {brandPanel.signupPoints.map((point) => (
                <li key={point} className="flex items-center gap-2.5">
                  <CircleCheck className="size-4.5 shrink-0 text-emerald-300" aria-hidden="true" />
                  {point}
                </li>
              ))}
            </ul>
          </>
        )}

        {/* The three-step path, so the form on the right never feels like a dead end.
            Sign-up already shows a progress bar, so only the login panel gets it. */}
        {variant === "login" ? (
          <ol className="mt-6 flex flex-wrap items-center gap-2 text-[12px] font-medium text-white/80">
            {steps.map((step, index) => (
              <li key={step.label} className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-pill border border-white/15 bg-white/10 py-1 pr-3 pl-1.5 whitespace-nowrap backdrop-blur-sm">
                  <span className="flex size-5 items-center justify-center rounded-full bg-white text-[10px] font-bold text-slate-900">
                    {index + 1}
                  </span>
                  <step.icon className="size-3.5 text-[#ffb39c]" aria-hidden="true" />
                  {step.label}
                </span>
                {index < steps.length - 1 ? (
                  <span aria-hidden="true" className="h-px w-4 bg-white/30" />
                ) : null}
              </li>
            ))}
          </ol>
        ) : null}
      </div>

      <figure
        className="relative mt-10 flex flex-1 animate-fade-up flex-col"
        style={{ animationDelay: "200ms" }}
      >
        <div className="relative min-h-72 flex-1 overflow-hidden rounded-3xl border border-white/15 shadow-[0_24px_50px_-24px_rgb(2_6_23/0.6)]">
          <Image
            src={photo.src}
            alt={photo.alt}
            fill
            sizes="(min-width: 1024px) 46vw, 0px"
            className="object-cover object-top"
          />
        </div>
        <figcaption className="mt-4 text-[13.5px] leading-6 text-white/75">
          {photo.caption}
        </figcaption>
      </figure>
    </aside>
  );
}

/** Dark-to-violet wash with soft glows, a fading dot grid, contour lines and grain. */
function Backdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <div className="absolute inset-0 bg-linear-to-br from-[#161436] via-[#2b2a6e] via-50% to-[#6d4bd8]" />
      <div className="absolute -top-32 -right-24 size-[460px] rounded-full bg-coral-500/30 blur-3xl motion-safe:animate-blob-drift" />
      <div className="absolute -bottom-40 -left-24 size-[420px] rounded-full bg-sky-500/25 blur-3xl motion-safe:animate-blob-drift-slow" />
      <div className="absolute inset-0 bg-[radial-gradient(rgb(255_255_255/0.35)_1px,transparent_1px)] [mask-image:radial-gradient(ellipse_at_top_right,black,transparent_65%)] bg-size-[22px_22px] opacity-60" />
      <svg
        className="absolute inset-x-0 bottom-0 h-44 w-full text-white/[0.07]"
        viewBox="0 0 800 160"
        preserveAspectRatio="none"
        fill="none"
        stroke="currentColor"
      >
        {[0, 1, 2, 3, 4].map((line) => (
          <path
            key={line}
            d={`M0 ${70 + line * 18} C 150 ${30 + line * 18}, 260 ${120 + line * 18}, 420 ${70 + line * 18} S 700 ${20 + line * 18}, 800 ${80 + line * 18}`}
          />
        ))}
      </svg>
      <div className="absolute inset-0 bg-noise opacity-[0.16] mix-blend-overlay" />
    </div>
  );
}
