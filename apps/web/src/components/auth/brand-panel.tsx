import {
  CircleCheck,
  ImageIcon,
  KeyRound,
  MessageCircle,
  Smartphone,
  Sparkles,
  TrendingUp,
} from "lucide-react";

import { Logo } from "@/components/brand/logo";
import { cn } from "@/lib/utils";

import type { ReactNode } from "react";

export type AuthVariant = "login" | "signup";

const leadBars = [30, 42, 36, 55, 48, 70, 100];

const steps = [
  { icon: Smartphone, label: "Your number" },
  { icon: KeyRound, label: "6-digit code" },
  { icon: Sparkles, label: "You're in" },
];

/**
 * Left half of the auth screens, desktop (≥1024px) only. Purely decorative: a dark-to-violet
 * textured panel (matching the landing hero) with the product's real value (orders, posts,
 * ad results) on glass cards, the three-step login path and a testimonial. Cards slide in
 * one by one (120ms stagger), then float up/down 6px on a 4s loop.
 */
export function BrandPanel({ variant }: { variant: AuthVariant }) {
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
              {[
                "No card needed",
                "Plans from ₹299/month",
                "Help in Hindi + English on WhatsApp",
              ].map((point) => (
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

      {/* Product cards: decorative, hidden from screen readers. */}
      <div aria-hidden="true" className="relative mt-10 flex flex-1 flex-col gap-4">
        <FloatingCard delay={0} className="w-72">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-emerald-400 to-teal-500 text-white shadow-md">
            <MessageCircle className="size-4.5" />
          </span>
          <span>
            <span className="block text-[13px] font-semibold text-slate-900">
              New WhatsApp order
            </span>
            <span className="block text-[12px] text-slate-500">Ravi Gupta · ₹640 · 2 min ago</span>
          </span>
        </FloatingCard>

        <FloatingCard delay={1} className="ml-24 w-80">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-pink-500 to-orange-400 text-white shadow-md">
            <ImageIcon className="size-4.5" />
          </span>
          <span className="flex-1">
            <span className="block text-[13px] font-semibold text-slate-900">
              Post published to Instagram
            </span>
            <span className="block text-[12px] text-slate-500">1.2k reach · 86 likes</span>
          </span>
          <CircleCheck className="size-5 shrink-0 text-emerald-500" />
        </FloatingCard>

        <FloatingCard delay={2} className="ml-8 w-64 flex-col items-stretch gap-2">
          <span className="text-[11px] font-medium text-slate-500">Ad results this week</span>
          <span className="flex items-center gap-2">
            <span className="font-display text-[22px] leading-7 font-extrabold text-slate-900">
              +38% leads
            </span>
            <span className="inline-flex items-center gap-1 rounded-pill bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">
              <TrendingUp className="size-3" />
              38%
            </span>
          </span>
          <span className="flex h-7 items-end gap-1">
            {leadBars.map((height, index) => (
              <span
                key={index}
                style={{ height: `${height}%` }}
                className={cn(
                  "w-3 rounded-sm",
                  index === leadBars.length - 1
                    ? "bg-linear-to-t from-accent-500 to-coral-500"
                    : "bg-accent-100",
                )}
              />
            ))}
          </span>
        </FloatingCard>
      </div>

      <figure className="relative mt-8 rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur-md">
        <blockquote className="font-display text-[18px] leading-7 font-semibold">
          “Got 3× more orders in 2 months.”
        </blockquote>
        <div className="mt-3 flex items-end justify-between gap-4">
          <figcaption className="flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-full bg-linear-to-br from-coral-500 to-pink-500 text-[11px] font-bold text-white">
              SS
            </span>
            <span>
              <span className="block text-[13px] font-semibold">Sharma Sweets</span>
              <span className="block text-[12px] text-white/70">Restaurant, Delhi</span>
            </span>
          </figcaption>
          <p className="flex items-center gap-2 text-[12px] text-white/75">
            <span className="flex -space-x-2">
              {["RK", "AP", "MN"].map((initials, index) => (
                <span
                  key={initials}
                  className={cn(
                    "flex size-6 items-center justify-center rounded-full text-[9px] font-bold text-white ring-2 ring-[#2b2a6e]",
                    ["bg-accent-500", "bg-sky-500", "bg-emerald-500"][index],
                  )}
                >
                  {initials}
                </span>
              ))}
            </span>
            Trusted by 2,000+ businesses
          </p>
        </div>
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

function FloatingCard({
  delay,
  className,
  children,
}: {
  delay: number;
  className?: string;
  children: ReactNode;
}) {
  return (
    // Outer: slide in (120ms stagger). Inner: float loop, offset per card.
    <div className="animate-fade-up" style={{ animationDelay: `${200 + delay * 120}ms` }}>
      <div
        className={cn(
          "flex animate-float items-center gap-3 rounded-2xl border border-white/60 bg-white/92 p-3.5 shadow-[0_24px_50px_-24px_rgb(2_6_23/0.6)] backdrop-blur",
          className,
        )}
        style={{ animationDelay: `${delay * -1.3}s` }}
      >
        {children}
      </div>
    </div>
  );
}
