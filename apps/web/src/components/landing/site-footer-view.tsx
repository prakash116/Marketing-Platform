import { ArrowUp, ArrowUpRight, Heart, MapPin, MessageCircle, ShieldCheck } from "lucide-react";
import Link from "next/link";

import { landingCopy } from "@/app/(marketing)/copy";
import { Logo } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/theme-toggle";

import { CountUp } from "./count-up";

import type { IndustryCard } from "./industries-section";
import type { PublicStats } from "@aurevia/shared";
import type { Route } from "next";

const copy = landingCopy.footer;

/** Dot colour per link column heading, in order. */
const DOTS = ["bg-[#818cf8]", "bg-[#f472b6]", "bg-[#34d399]", "bg-[#fb923c]"] as const;

export interface FooterStat {
  key: "creators" | "businesses" | "jobsPosted";
  value: number;
  label: string;
}

/** The three public counts worth showing, in order, skipping zeros. Never money. */
export function footerStats(stats: PublicStats | null): FooterStat[] {
  if (!stats) return [];
  const all: FooterStat[] = [
    { key: "creators", value: stats.creators, label: copy.stats.creators },
    { key: "businesses", value: stats.businesses, label: copy.stats.businesses },
    { key: "jobsPosted", value: stats.jobsPosted, label: copy.stats.jobsPosted },
  ];
  return all.filter((stat) => stat.value > 0);
}

export interface SiteFooterViewProps {
  stats: FooterStat[];
  industries: IndustryCard[];
  whatsapp: string | null;
}

/**
 * Dark textured footer: brand block with trust badges, live counts and a WhatsApp button; four
 * link columns from `copy.ts` (so they are easy to audit); a row of popular creator searches;
 * and a bottom bar with the theme toggle and a back-to-top link.
 */
export function SiteFooterView({ stats, industries, whatsapp }: SiteFooterViewProps) {
  const year = new Date().getFullYear();
  return (
    <footer
      aria-label={copy.label}
      className="relative isolate mt-20 overflow-hidden bg-[#0b0d1a] text-white lg:mt-28"
    >
      <Backdrop />
      <div className="mx-auto max-w-400 px-4 pt-14 pb-8 lg:w-[92%] lg:px-0 lg:pt-20">
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-[minmax(0,2.2fr)_repeat(4,minmax(0,1fr))] lg:gap-8">
          <div className="col-span-2 lg:col-span-1 lg:pr-10">
            <Logo size={36} />
            <p className="mt-5 max-w-sm font-display text-[20px] leading-7 font-bold tracking-tight text-white/90">
              {copy.tagline}
            </p>
            <ul className="mt-5 flex flex-wrap gap-2 text-[12px] font-semibold text-white/80">
              <li className="inline-flex items-center gap-1.5 rounded-pill border border-white/10 bg-white/5 px-3 py-1.5">
                <ShieldCheck aria-hidden="true" className="size-3.5 text-[#6ee7b7]" />
                {copy.badges.secure}
              </li>
              <li className="inline-flex items-center gap-1.5 rounded-pill border border-white/10 bg-white/5 px-3 py-1.5">
                <MapPin aria-hidden="true" className="size-3.5 text-[#fdba74]" />
                {copy.badges.local}
              </li>
            </ul>

            {stats.length > 0 ? (
              <dl
                aria-label={copy.liveLabel}
                className="mt-7 grid grid-cols-3 gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-4"
              >
                {stats.map((stat) => (
                  <div key={stat.key} className="min-w-0">
                    <dd className="font-display text-[22px] leading-none font-extrabold tracking-tight tabular-nums sm:text-[26px]">
                      <CountUp value={stat.value} format="count" />
                    </dd>
                    <dt className="mt-1.5 truncate text-[12px] text-white/55">{stat.label}</dt>
                  </div>
                ))}
              </dl>
            ) : null}

            {whatsapp ? (
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <a
                  href={whatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group/wa inline-flex h-11 items-center gap-2 rounded-pill bg-[#25d366] px-4.5 text-[14px] font-semibold text-[#06281a] shadow-[0_12px_24px_-12px_rgb(37_211_102/0.8)] transition-[transform,filter] duration-300 ease-expo hover:-translate-y-px hover:brightness-105 focus-visible:ring-2 focus-visible:ring-white/80 focus-visible:outline-none"
                >
                  <MessageCircle aria-hidden="true" className="size-4" />
                  {copy.whatsapp}
                  <ArrowUpRight
                    aria-hidden="true"
                    className="size-4 transition-transform duration-300 group-hover/wa:translate-x-0.5 group-hover/wa:-translate-y-0.5"
                  />
                </a>
                <span className="text-[12px] text-white/50">{copy.whatsappNote}</span>
              </div>
            ) : null}
          </div>

          {copy.columns.map((column, index) => (
            <nav key={column.title} aria-label={column.title}>
              <p className="inline-flex items-center gap-2 text-[12px] font-bold tracking-wider text-white uppercase">
                <span
                  aria-hidden="true"
                  className={`size-1.5 rounded-full ${DOTS[index % DOTS.length] ?? DOTS[0]}`}
                />
                {column.title}
              </p>
              <ul className="mt-5 flex flex-col gap-1">
                {column.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href as Route}
                      prefetch={false}
                      className="group/link relative inline-flex min-h-11 items-center gap-1 text-[14.5px] text-white/60 transition-[color,transform] duration-200 hover:translate-x-0.5 hover:text-white focus-visible:rounded focus-visible:ring-2 focus-visible:ring-accent-400 focus-visible:outline-none lg:min-h-9"
                    >
                      <span className="relative">
                        {link.label}
                        <span
                          aria-hidden="true"
                          className="absolute inset-x-0 -bottom-0.5 h-px origin-left scale-x-0 bg-linear-to-r from-accent-400 to-coral-400 transition-transform duration-300 ease-expo group-hover/link:scale-x-100"
                        />
                      </span>
                      <ArrowUpRight
                        aria-hidden="true"
                        className="size-3.5 -translate-x-1 opacity-0 transition-[opacity,transform] duration-200 group-hover/link:translate-x-0 group-hover/link:opacity-100"
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        {industries.length > 0 ? (
          <nav
            aria-label={copy.industriesLabel}
            className="mt-12 flex flex-col gap-3 border-t border-white/10 pt-6 sm:flex-row sm:items-center sm:gap-5"
          >
            <p className="shrink-0 text-[12px] font-bold tracking-wider text-white/60 uppercase">
              {copy.industriesLabel}
            </p>
            <ul className="-mx-4 scrollbar-none flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0 sm:pb-0">
              {industries.map((card) => (
                <li key={card.key} className="shrink-0">
                  <Link
                    href={card.href}
                    prefetch={false}
                    className="inline-flex h-9 items-center rounded-pill border border-white/10 bg-white/5 px-3.5 text-[13px] font-medium whitespace-nowrap text-white/75 transition-colors hover:border-white/25 hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-accent-400 focus-visible:outline-none"
                  >
                    {card.name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ) : null}

        <div className="mt-8 flex flex-col gap-4 border-t border-white/10 pt-6 text-[13px] text-white/50 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <p>{copy.copyright(year)}</p>
            <p className="inline-flex items-center gap-1.5">
              <Heart aria-hidden="true" className="size-3.5 fill-coral-500 text-coral-500" />
              {copy.madeIn}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle
              variant="ghost"
              className="size-10 rounded-full border border-white/15 bg-white/5 text-white/80 hover:bg-white/10 hover:text-white [&_svg]:size-[18px]"
            />
            <a
              href="#top"
              className="group/top inline-flex h-10 items-center gap-2 rounded-pill border border-white/15 bg-white/5 px-3.5 font-semibold text-white/80 transition-colors hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-accent-400 focus-visible:outline-none"
            >
              {copy.backToTop}
              <ArrowUp
                aria-hidden="true"
                className="size-3.5 transition-transform duration-200 group-hover/top:-translate-y-0.5"
              />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}

function Backdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
      <div className="absolute inset-0 bg-linear-to-b from-[#12102a] via-[#0b0d1a] to-[#0b0d1a]" />
      <div className="absolute -top-40 left-1/4 size-[30rem] rounded-full bg-accent-600/25 blur-3xl motion-safe:animate-blob-drift" />
      <div className="absolute -right-32 -bottom-40 size-[28rem] rounded-full bg-coral-500/15 blur-3xl motion-safe:animate-blob-drift-slow" />
      <div className="absolute inset-0 bg-[linear-gradient(to_right,rgb(255_255_255/0.035)_1px,transparent_1px),linear-gradient(to_bottom,rgb(255_255_255/0.035)_1px,transparent_1px)] mask-[linear-gradient(to_bottom,black,transparent_70%)] bg-[size:56px_56px]" />
      <div className="absolute inset-0 bg-noise opacity-[0.25] mix-blend-soft-light" />
      <div className="absolute inset-x-0 top-0 h-0.5 bg-linear-to-r from-accent-500 via-violet-500 to-coral-500 opacity-80" />
      <p className="absolute -bottom-10 left-1/2 -translate-x-1/2 font-display text-[22vw] leading-none font-extrabold tracking-tighter whitespace-nowrap text-white/[0.025] select-none lg:text-[200px]">
        AUREVIA
      </p>
    </div>
  );
}
