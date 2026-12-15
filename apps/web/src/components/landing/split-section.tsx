import { formatINRCompact } from "@aurevia/shared";
import { ArrowUpRight, Check, TrendingUp } from "lucide-react";
import Link from "next/link";

import { landingCopy } from "@/app/(marketing)/copy";
import { Reveal } from "@/components/motion/reveal";
import { authLinks } from "@/components/site-header/nav-config";
import { getFeaturedCreators } from "@/lib/api/landing";
import { fadeUp, stagger } from "@/lib/motion";
import { cn } from "@/lib/utils";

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
              "mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-full",
              dark ? "bg-white/15 text-white" : "bg-accent-600 text-white",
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
            : "bg-accent-600 text-white focus-visible:ring-accent-600 focus-visible:ring-offset-background",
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
            : "text-accent-700 focus-visible:ring-accent-600",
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
    <div className="w-64 rounded-2xl bg-card p-5 text-foreground shadow-float">
      <p className="text-[13px] font-semibold text-muted-foreground">{earnings.title}</p>
      <p className="mt-1 font-display text-[32px] leading-10 font-extrabold tracking-[-0.02em] tabular-nums">
        {formatINRCompact(earnings.amountPaise)}
      </p>
      <p className="mt-1 inline-flex items-center gap-1 text-[13px] font-semibold text-success">
        <TrendingUp className="size-4" aria-hidden="true" />
        {earnings.delta}
      </p>
      <dl className="mt-4 flex flex-col gap-1.5 border-t border-border pt-3 text-[13px] text-text-secondary">
        <dd>{earnings.jobs}</dd>
        <dd>{earnings.payout}</dd>
      </dl>
    </div>
  );
}

function Panel({
  dark,
  eyebrow,
  title,
  children,
  mock,
}: {
  dark?: boolean;
  eyebrow: string;
  title: string;
  children: ReactNode;
  mock: ReactNode;
}) {
  return (
    <Reveal
      variants={fadeUp}
      className={cn(
        "relative flex flex-col gap-8 overflow-hidden rounded-3xl p-6 sm:p-8 lg:p-10",
        dark ? "bg-surface-dark text-white" : "bg-tint-lavender text-foreground",
      )}
    >
      <div>
        <p
          className={cn(
            "text-[13px] font-semibold tracking-wide uppercase",
            dark ? "text-white/70" : "text-accent-700",
          )}
        >
          {eyebrow}
        </p>
        <h3 className="mt-3 font-display text-[28px] leading-8 font-extrabold tracking-[-0.02em] sm:text-[32px] sm:leading-10">
          {title}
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
    <section aria-label={copy.label} className="mx-auto max-w-300 px-4 pt-20 lg:px-8 lg:pt-28">
      <Reveal variants={stagger(0.1)} className="grid gap-6 lg:grid-cols-2">
        <Panel
          eyebrow={copy.business.eyebrow}
          title={copy.business.title}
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
