import { formatINRCompact } from "@aurevia/shared";
import { ArrowUpRight, Check, TrendingUp, Wallet } from "lucide-react";
import Link from "next/link";

import { landingCopy } from "@/app/(marketing)/copy";
import { Reveal } from "@/components/motion/reveal";
import { authLinks } from "@/components/site-header/nav-config";
import { getFeaturedCreators } from "@/lib/api/landing";
import { cn } from "@/lib/utils";

import { AccentTitle } from "./accent-title";
import { CreatorMediaCard } from "./creator-media-card";
import { TiltOnHover } from "./tilt-on-hover";

import type { ReactNode } from "react";

const copy = landingCopy.split;

function Points({ items, dark }: { items: readonly string[]; dark?: boolean }) {
  return (
    <ul className="mt-6 flex flex-col gap-3">
      {items.map((item) => (
        <li key={item} className="flex items-start gap-3 text-[15px] leading-6">
          <span
            className={cn(
              "mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-full shadow-sm",
              dark
                ? "bg-linear-to-br from-[#34d399] to-[#14b8a6] text-[#06281d]"
                : "bg-linear-to-br from-accent-500 to-[#8b5cf6] text-white",
            )}
          >
            <Check className="size-3" aria-hidden="true" />
          </span>
          <span className={dark ? "text-white/85" : "text-text-secondary"}>{item}</span>
        </li>
      ))}
    </ul>
  );
}

function Ctas({
  primary,
  secondary,
  dark,
}: {
  primary: { href: string; label: string };
  secondary: { href: string; label: string };
  dark?: boolean;
}) {
  return (
    <div className="mt-8 flex flex-wrap items-center gap-3">
      <Link
        href={primary.href}
        className={cn(
          "inline-flex h-12 items-center rounded-pill px-6 text-[15px] font-semibold transition-[transform,box-shadow] duration-250 ease-expo hover:-translate-y-0.5 hover:shadow-card-hover focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none",
          dark
            ? "bg-white text-surface-dark focus-visible:ring-white/80 focus-visible:ring-offset-surface-dark"
            : "bg-linear-to-r from-accent-600 via-accent-500 to-coral-500 text-white shadow-[0_10px_24px_-10px_rgb(99_102_241/0.7)] focus-visible:ring-accent-600 focus-visible:ring-offset-background",
        )}
      >
        {primary.label}
      </Link>
      <Link
        href={secondary.href}
        className={cn(
          "inline-flex h-12 items-center gap-1 rounded-pill px-4 text-[15px] font-semibold underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:outline-none",
          dark
            ? "text-white focus-visible:ring-white/80"
            : "text-accent-700 focus-visible:ring-accent-600 dark:text-accent-300",
        )}
      >
        {secondary.label}
        <ArrowUpRight className="size-4" aria-hidden="true" />
      </Link>
    </div>
  );
}

/** The creator-side mock: a small earnings tile with demo numbers from `copy.ts`. */
export function EarningsMock() {
  const earnings = copy.creator.earnings;
  return (
    <div className="w-64 rounded-2xl bg-card p-5 text-foreground shadow-float ring-1 ring-white/10">
      <div className="flex items-center justify-between">
        <p className="text-[13px] font-semibold text-muted-foreground">{earnings.title}</p>
        <span
          aria-hidden="true"
          className="grid size-7 place-items-center rounded-lg bg-[#e3f7ee] text-[#119c66]"
        >
          <Wallet className="size-4" />
        </span>
      </div>
      <p className="mt-1 font-display text-[32px] leading-10 font-extrabold tracking-[-0.02em] tabular-nums">
        {formatINRCompact(earnings.amountPaise)}
      </p>
      <p className="mt-1 inline-flex items-center gap-1 text-[13px] font-semibold text-success">
        <TrendingUp className="size-4" aria-hidden="true" />
        {earnings.delta}
      </p>
      <div aria-hidden="true" className="mt-3 flex h-10 items-end gap-1">
        {[35, 50, 40, 62, 55, 78, 100].map((h, i) => (
          <span
            key={i}
            className={cn(
              "flex-1 rounded-sm",
              i === 6 ? "bg-linear-to-t from-accent-600 to-coral-400" : "bg-accent-100",
            )}
            style={{ height: `${h}%` }}
          />
        ))}
      </div>
      <ul className="mt-4 flex flex-col gap-1.5 border-t border-border pt-3 text-[13px] text-text-secondary">
        <li>{earnings.jobs}</li>
        <li>{earnings.payout}</li>
      </ul>
    </div>
  );
}

/** Texture behind a panel: wash, glows, dot grid, fine lines, grain and rings behind the mock. */
function PanelBackdrop({ dark }: { dark?: boolean }) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <div
        className={cn(
          "absolute inset-0",
          dark
            ? "bg-linear-to-br from-[#14122e] via-surface-dark to-[#2a1a2e]"
            : "bg-linear-to-br from-[#e9e7ff] via-tint-lavender to-[#ffe9e1] dark:from-[#232548] dark:via-[#1c1f3a] dark:to-[#2c2230]",
        )}
      />
      <div
        className={cn(
          "absolute -top-24 -right-16 size-80 rounded-full blur-3xl motion-safe:animate-blob-drift",
          dark ? "bg-accent-500/35" : "bg-[#a5b4fc]/50",
        )}
      />
      <div
        className={cn(
          "absolute -bottom-28 -left-16 size-96 rounded-full blur-3xl motion-safe:animate-blob-drift-slow",
          dark ? "bg-coral-500/25" : "bg-[#fdba74]/40",
        )}
      />
      <div
        className={cn(
          "absolute inset-0 bg-dot-grid mask-[radial-gradient(ellipse_at_75%_80%,black_5%,transparent_60%)]",
          dark ? "text-white/[0.12]" : "text-accent-900/[0.12]",
        )}
      />
      <div
        className={cn(
          "absolute inset-0 mask-[linear-gradient(to_bottom,black,transparent_55%)] bg-[size:48px_48px]",
          dark
            ? "bg-[linear-gradient(to_right,rgb(255_255_255/0.04)_1px,transparent_1px),linear-gradient(to_bottom,rgb(255_255_255/0.04)_1px,transparent_1px)]"
            : "bg-[linear-gradient(to_right,rgb(255_255_255/0.6)_1px,transparent_1px),linear-gradient(to_bottom,rgb(255_255_255/0.6)_1px,transparent_1px)] dark:opacity-10",
        )}
      />
      <div className="absolute inset-0 bg-noise opacity-[0.2] mix-blend-soft-light" />
      <div className="absolute right-[18%] bottom-[22%] hidden sm:block">
        {[200, 300, 400].map((size) => (
          <span
            key={size}
            className={cn(
              "absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border",
              dark ? "border-white/[0.07]" : "border-accent-500/15",
            )}
            style={{ width: size, height: size }}
          />
        ))}
      </div>
      <div
        className={cn(
          "absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent to-transparent",
          dark ? "via-white/25" : "via-white",
        )}
      />
    </div>
  );
}

function Panel({
  dark,
  eyebrow,
  title,
  accent,
  children,
  mock,
}: {
  dark?: boolean;
  eyebrow: string;
  title: string;
  accent?: string;
  children: ReactNode;
  mock: ReactNode;
}) {
  return (
    <Reveal
      className={cn(
        "relative isolate flex flex-col gap-8 overflow-hidden rounded-3xl p-6 ring-1 sm:p-8 lg:p-10",
        dark ? "text-white ring-white/10" : "text-foreground ring-accent-900/5",
      )}
    >
      <PanelBackdrop dark={dark} />
      <div>
        <p
          className={cn(
            "inline-flex items-center gap-2 rounded-pill border px-3 py-1 text-[12px] font-bold tracking-wider uppercase backdrop-blur-sm",
            dark
              ? "border-white/15 bg-white/10 text-white/80"
              : "border-white/80 bg-white/60 text-accent-700 shadow-sm dark:border-white/10 dark:bg-white/5 dark:text-accent-300",
          )}
        >
          <span
            aria-hidden="true"
            className={cn(
              "size-1.5 rounded-full",
              dark ? "bg-[#34d399]" : "bg-linear-to-r from-accent-500 to-coral-500",
            )}
          />
          {eyebrow}
        </p>
        <h3 className="mt-3 font-display text-[28px] leading-8 font-extrabold tracking-[-0.02em] sm:text-[32px] sm:leading-10">
          <AccentTitle text={title} accent={accent} tone={dark ? "light" : "brand"} />
        </h3>
        {children}
      </div>
      <div className="flex justify-center sm:justify-end sm:pr-4">{mock}</div>
    </Reveal>
  );
}

/**
 * Two panels side by side from `lg`: businesses (lavender, a real featured creator card as the
 * mock) and creators (dark surface, a demo earnings tile). Every CTA is a real route.
 */
export async function SplitSection() {
  const creators = await getFeaturedCreators(1);
  const featured = creators?.[0];
  return (
    <section
      aria-label={copy.label}
      className="mx-auto max-w-400 px-4 pt-20 lg:w-[92%] lg:px-0 lg:pt-28"
    >
      <Reveal group step={0.1} className="grid gap-6 lg:grid-cols-2">
        <Panel
          eyebrow={copy.business.eyebrow}
          title={copy.business.title}
          accent={copy.business.accent}
          mock={
            featured ? (
              <TiltOnHover className="w-56">
                <CreatorMediaCard creator={featured} />
              </TiltOnHover>
            ) : null
          }
        >
          <Points items={copy.business.points} />
          <Ctas
            primary={{ href: authLinks.signup, label: copy.business.cta }}
            secondary={{ href: "/creators", label: copy.business.secondary }}
          />
        </Panel>
        <Panel
          dark
          eyebrow={copy.creator.eyebrow}
          title={copy.creator.title}
          accent={copy.creator.accent}
          mock={
            <TiltOnHover>
              <EarningsMock />
            </TiltOnHover>
          }
        >
          <Points items={copy.creator.points} dark />
          <Ctas
            dark
            primary={{ href: authLinks.signup, label: copy.creator.cta }}
            secondary={{ href: "/jobs", label: copy.creator.secondary }}
          />
        </Panel>
      </Reveal>
    </section>
  );
}
