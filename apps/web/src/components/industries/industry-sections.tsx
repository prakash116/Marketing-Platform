import { ArrowRight, ArrowUpRight, Plus, ShieldCheck } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { AccentTitle } from "@/components/landing/accent-title";
import { Reveal } from "@/components/motion/reveal";
import { cn } from "@/lib/utils";

import { IndustryArtefact } from "./artefacts";
import { type IndustryCopy, SHARED, industriesCopy } from "./copy";
import {
  INDUSTRY_ICONS,
  INDUSTRY_LAYOUTS,
  INDUSTRY_PALETTES,
  INDUSTRY_PHOTOS,
  INDUSTRY_SLUGS,
  type IndustrySlug,
  type SectionKey,
} from "./industries";

import type { Route } from "next";
import type { ReactNode } from "react";

/*
 * Every section here comes in several shapes, and each page picks one of each
 * through INDUSTRY_LAYOUTS. The data behind them is the same (five moments,
 * four plays, a list of stages); the page a visitor sees is not.
 */

function Heading({
  id,
  eyebrow,
  title,
  accent,
  subtitle,
  slug,
  align = "left",
}: {
  id: string;
  eyebrow: string;
  title: string;
  accent: string;
  subtitle?: string;
  slug: IndustrySlug;
  align?: "left" | "center";
}) {
  const palette = INDUSTRY_PALETTES[slug];
  return (
    <Reveal className={cn("max-w-2xl", align === "center" && "mx-auto text-center")}>
      <p
        className={cn(
          "inline-flex items-center gap-2 rounded-pill px-3 py-1 text-[12px] font-bold tracking-wider uppercase",
          palette.soft,
        )}
      >
        <span aria-hidden="true" className={cn("size-1.5 rounded-full", palette.dot)} />
        {eyebrow}
      </p>
      <h2
        id={id}
        className="mt-4 font-display text-[30px] leading-9 font-extrabold tracking-[-0.02em] text-foreground sm:text-[40px] sm:leading-[48px]"
      >
        <AccentTitle text={title} accent={accent} />
      </h2>
      {subtitle ? (
        <p className="mt-4 text-[16px] leading-7 text-text-secondary">{subtitle}</p>
      ) : null}
    </Reveal>
  );
}

const SECTION = "mx-auto max-w-400 px-4 pt-20 lg:w-[92%] lg:px-0 lg:pt-28";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Whether a stage label such as "Mar – Apr" or "Aug" covers the month `m`. */
function coversMonth(all: readonly string[], label: string, m: string): boolean {
  const [a, b] = label.split(/\s*[–-]\s*/);
  const from = all.indexOf(a ?? "");
  const to = b ? all.indexOf(b) : from;
  const at = all.indexOf(m);
  if (from < 0 || at < 0) return false;
  return at - from >= 0 && to - at >= 0;
}

/** The drawn artefact, placed by whichever section the layout gives it to. */
function Artefact({
  slug,
  section,
  className,
}: {
  slug: IndustrySlug;
  section: SectionKey;
  className?: string;
}) {
  if (INDUSTRY_LAYOUTS[slug].artefactIn !== section) return null;
  return (
    <Reveal variant="scale" className={cn("mx-auto w-full max-w-xl", className)}>
      <IndustryArtefact slug={slug} />
    </Reveal>
  );
}

function Chip({ slug, children }: { slug: IndustrySlug; children: ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex w-fit rounded-pill px-2.5 py-1 text-[11.5px] font-bold",
        INDUSTRY_PALETTES[slug].soft,
      )}
    >
      {children}
    </span>
  );
}

/* ------------------------------------------------------------------ week */

export function WeekSection({ slug }: { slug: IndustrySlug }) {
  const copy = industriesCopy.industries[slug].week;
  const layout = INDUSTRY_LAYOUTS[slug];
  const palette = INDUSTRY_PALETTES[slug];
  const moments = copy.moments;

  let body: ReactNode;
  const aside: ReactNode = <Artefact slug={slug} section="week" />;

  if (layout.week === "chat") {
    // A restaurant's day as a conversation thread: times down the left, messages to the right.
    body = (
      <div
        role="list"
        className="relative ml-3 flex flex-col gap-5 border-l-2 border-dashed border-border pl-8"
      >
        {moments.map((m) => (
          <Reveal key={`${m.day}-${m.time}`} role="listitem" className="relative">
            <span
              aria-hidden="true"
              className={cn(
                "absolute top-3 -left-[2.45rem] size-4 rounded-full ring-4 ring-background",
                palette.dot,
              )}
            />
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="text-text-tertiary font-mono text-[12.5px] font-semibold tabular-nums">
                {m.day} · {m.time}
              </span>
              <Chip slug={slug}>{m.channel}</Chip>
            </div>
            <p className="mt-2 w-fit max-w-xl rounded-2xl rounded-tl-md border border-border bg-card px-4 py-3 text-[15px] leading-6 font-semibold text-foreground shadow-sm">
              {m.what}
            </p>
          </Reveal>
        ))}
      </div>
    );
  } else if (layout.week === "book") {
    // A salon's appointment book: seven day columns, the five moments pinned into them.
    const days = SHARED.timetableDays;
    body = (
      <div className="overflow-x-auto rounded-3xl border border-border bg-card">
        <div role="list" className="grid min-w-200 grid-cols-7 divide-x divide-border">
          {days.map((day) => {
            const m = moments.find((x) => x.day === day);
            return (
              <div key={day} role={m ? "listitem" : undefined} className="flex min-h-56 flex-col">
                <div
                  className={cn(
                    "border-b border-border px-3 py-2.5 text-center text-[12px] font-bold tracking-wider uppercase",
                    m ? palette.soft : "text-text-tertiary",
                  )}
                >
                  {day}
                </div>
                <div className="flex flex-1 flex-col gap-2 p-2.5">
                  {m ? (
                    <Reveal
                      className={cn(
                        "rounded-xl border-l-4 bg-linear-to-br p-3 dark:from-white/[0.04] dark:to-transparent",
                        palette.wash,
                        palette.text.replace("text-", "border-"),
                      )}
                    >
                      <span className="text-text-tertiary font-mono text-[11.5px] font-semibold">
                        {m.time}
                      </span>
                      <p className="mt-1 text-[13.5px] leading-5 font-semibold text-foreground">
                        {m.what}
                      </p>
                      <span className={cn("mt-2 inline-block text-[11px] font-bold", palette.text)}>
                        {m.channel}
                      </span>
                    </Reveal>
                  ) : (
                    <span className="text-text-tertiary rounded-xl border border-dashed border-border p-3 text-center text-[12px]">
                      {SHARED.openSlot}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  } else if (layout.week === "strip") {
    // A sale week as one horizontal strip with the hour marked on it.
    body = (
      <div className="relative">
        <span
          aria-hidden="true"
          className={cn(
            "absolute top-5 right-6 left-6 hidden h-1 rounded-full lg:block",
            palette.tile,
          )}
        />
        <div role="list" className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
          {moments.map((m, i) => (
            <Reveal key={`${m.day}-${m.time}`} role="listitem" className="relative">
              <span
                aria-hidden="true"
                className={cn(
                  "relative z-10 mx-auto hidden size-11 place-items-center rounded-full text-[12px] font-extrabold ring-4 ring-background lg:grid",
                  palette.tile,
                )}
              >
                {m.day}
              </span>
              <div
                className={cn(
                  "mt-4 rounded-2xl border border-border bg-linear-to-b p-5 dark:from-white/[0.03] dark:to-transparent",
                  palette.wash,
                )}
              >
                <div className="flex items-center justify-between">
                  <span className="text-text-tertiary font-mono text-[12.5px] font-semibold">
                    {m.time}
                  </span>
                  <span
                    className={cn("font-display text-[12px] font-bold opacity-60", palette.text)}
                    aria-hidden="true"
                  >
                    {String(i + 1).padStart(2, "0")}
                  </span>
                </div>
                <p className="mt-3 text-[15px] leading-6 font-semibold text-foreground">{m.what}</p>
                <div className="mt-3">
                  <Chip slug={slug}>{m.channel}</Chip>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    );
  } else if (layout.week === "roster") {
    // A clinic's roster: a plain table.
    body = (
      <div className="overflow-x-auto rounded-3xl border border-border bg-card">
        <table className="w-full min-w-160 text-left text-[14.5px]">
          <thead>
            <tr className={cn("text-[11.5px] font-bold tracking-wider uppercase", palette.soft)}>
              <th scope="col" className="px-5 py-3">
                {SHARED.weekDayLabel}
              </th>
              <th scope="col" className="px-5 py-3">
                {SHARED.timeLabel}
              </th>
              <th scope="col" className="px-5 py-3">
                {SHARED.whatLabel}
              </th>
              <th scope="col" className="px-5 py-3">
                {SHARED.channelLabel}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {moments.map((m) => (
              <tr key={`${m.day}-${m.time}`}>
                <th scope="row" className="px-5 py-4 font-semibold text-foreground">
                  {m.day}
                </th>
                <td className="px-5 py-4 font-mono text-[13px] text-text-secondary tabular-nums">
                  {m.time}
                </td>
                <td className="px-5 py-4 text-foreground">{m.what}</td>
                <td className="px-5 py-4">
                  <Chip slug={slug}>{m.channel}</Chip>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  } else if (layout.week === "board") {
    // A gym's class board: dark, monospace, led-style.
    body = (
      <div className="rounded-3xl bg-[#0a0f1c] p-5 text-white ring-1 ring-white/10 sm:p-7">
        <div className="flex items-center justify-between text-[11px] font-bold tracking-[0.2em] text-white/50 uppercase">
          <span>{SHARED.boardHeading}</span>
          <span
            aria-hidden="true"
            className={cn("size-2 rounded-full motion-safe:animate-pulse", palette.dot)}
          />
        </div>
        <div role="list" className="mt-4 divide-y divide-white/10">
          {moments.map((m) => (
            <Reveal
              key={`${m.day}-${m.time}`}
              role="listitem"
              className="grid grid-cols-[3.5rem_5.5rem_minmax(0,1fr)] items-center gap-3 py-3.5 font-mono text-[13.5px] sm:grid-cols-[4rem_6rem_minmax(0,1fr)_8rem]"
            >
              <span
                className={cn(
                  "font-bold",
                  palette.text.replace("-700", "-300").replace("dark:", ""),
                )}
              >
                {m.day.toUpperCase()}
              </span>
              <span className="text-white/60 tabular-nums">{m.time}</span>
              <span className="font-sans text-[14.5px] font-semibold">{m.what}</span>
              <span className="col-span-3 text-[11.5px] tracking-wider text-white/50 uppercase sm:col-span-1 sm:text-right">
                {m.channel}
              </span>
            </Reveal>
          ))}
        </div>
      </div>
    );
  } else {
    // A coaching centre's timetable: Mon–Sat columns, each moment a period.
    const days = SHARED.timetableDays.slice(0, 6);
    body = (
      <div className="overflow-x-auto">
        <div role="list" className="grid min-w-180 grid-cols-6 gap-2">
          {days.map((day) => {
            const m = moments.find((x) => x.day === day);
            return (
              <div key={day} role={m ? "listitem" : undefined} className="flex flex-col gap-2">
                <div className="rounded-xl bg-muted px-2 py-2 text-center text-[12px] font-bold tracking-wider text-text-secondary uppercase">
                  {day}
                </div>
                {m ? (
                  <Reveal
                    className={cn(
                      "flex min-h-44 flex-col rounded-2xl border-t-4 bg-card p-4 shadow-sm ring-1 ring-border",
                      palette.text.replace("text-", "border-"),
                    )}
                  >
                    <span className="text-text-tertiary font-mono text-[11.5px] font-semibold">
                      {m.time}
                    </span>
                    <p className="mt-2 flex-1 text-[14px] leading-5 font-semibold text-foreground">
                      {m.what}
                    </p>
                    <Chip slug={slug}>{m.channel}</Chip>
                  </Reveal>
                ) : (
                  <div className="min-h-44 rounded-2xl border border-dashed border-border bg-[linear-gradient(to_bottom,transparent_27px,rgb(15_23_42/0.06)_28px)] bg-size-[100%_28px]" />
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  const sideBySide = layout.artefactIn === "week";
  return (
    <section aria-labelledby="industry-week-title" className={cn(SECTION, "scroll-mt-24")}>
      <Heading id="industry-week-title" slug={slug} {...copy} />
      <div
        className={cn(
          "mt-12",
          sideBySide && "grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] lg:items-start",
        )}
      >
        {/* min-w-0: a grid item would otherwise grow to fit the scrollable book inside it. */}
        <Reveal group step={0.08} className="min-w-0">
          {body}
        </Reveal>
        {sideBySide ? <div className="min-w-0 lg:sticky lg:top-28">{aside}</div> : null}
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------- plays */

export function PlaysSection({ slug }: { slug: IndustrySlug }) {
  const copy = industriesCopy.industries[slug].plays;
  const layout = INDUSTRY_LAYOUTS[slug];
  const palette = INDUSTRY_PALETTES[slug];
  const items = copy.items;

  let body: ReactNode;
  if (layout.plays === "menu") {
    // One tall menu card, dotted leaders between the dish and its channel.
    body = (
      <div className="mx-auto max-w-3xl rounded-[2rem] border-2 border-border bg-card p-8 shadow-[0_30px_60px_-40px_rgb(15_23_42/0.4)] sm:p-12">
        <p
          className={cn(
            "text-center text-[11px] font-bold tracking-[0.3em] uppercase",
            palette.text,
          )}
        >
          {SHARED.menuHeading}
        </p>
        <div className="mt-8 flex flex-col gap-8">
          {items.map((play, i) => (
            <Reveal key={play.title}>
              <article>
                <div className="flex items-baseline gap-3">
                  <h3 className="font-display text-[20px] leading-7 font-bold text-foreground">
                    {play.title}
                  </h3>
                  <span
                    aria-hidden="true"
                    className="flex-1 border-b-2 border-dotted border-border"
                  />
                  <Chip slug={slug}>{play.channel}</Chip>
                </div>
                <p className="mt-2 text-[14.5px] leading-6 text-text-secondary">{play.body}</p>
                <p
                  className={cn(
                    "mt-3 rounded-xl border-l-4 bg-linear-to-r px-4 py-2.5 text-[13.5px] leading-5 text-slate-900 italic dark:from-white/[0.05] dark:to-transparent dark:text-white/85",
                    palette.wash,
                    palette.text.replace("text-", "border-"),
                  )}
                >
                  “{play.sample}”
                </p>
                {i < items.length - 1 ? (
                  <span aria-hidden="true" className="mt-8 block h-px bg-border" />
                ) : null}
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    );
  } else if (layout.plays === "split") {
    // Two big rows: text one side, the sample as a phone bubble the other, alternating.
    body = (
      <div className="flex flex-col gap-6">
        {items.map((play, i) => (
          <Reveal key={play.title}>
            <article
              className={cn(
                "grid items-center gap-6 rounded-3xl border border-border bg-card p-6 lg:grid-cols-2 lg:p-8",
                i % 2 === 1 && "lg:[&>*:first-child]:order-2",
              )}
            >
              <div>
                <Chip slug={slug}>{play.channel}</Chip>
                <h3 className="mt-4 font-display text-[22px] leading-7 font-bold text-foreground">
                  {play.title}
                </h3>
                <p className="mt-2 text-[15px] leading-7 text-text-secondary">{play.body}</p>
              </div>
              <div
                className={cn(
                  "rounded-2xl bg-linear-to-br p-6 dark:from-white/[0.04] dark:to-transparent",
                  palette.wash,
                )}
              >
                <p className="ml-auto max-w-[90%] rounded-2xl rounded-br-md bg-white px-4 py-3 text-[14px] leading-6 text-slate-900 shadow-sm ring-1 ring-black/5">
                  {play.sample}
                </p>
              </div>
            </article>
          </Reveal>
        ))}
      </div>
    );
  } else if (layout.plays === "catalogue") {
    // A 4-up product grid, each play a "product" with a tinted top.
    const tops = [
      "from-amber-200 to-rose-300",
      "from-emerald-200 to-teal-400",
      "from-sky-200 to-indigo-400",
      "from-orange-200 to-red-400",
    ];
    body = (
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((play, i) => (
          <Reveal key={play.title}>
            <article className="flex h-full flex-col overflow-hidden rounded-3xl border border-border bg-card">
              <div className={cn("relative aspect-[5/4] bg-linear-to-br", tops[i])}>
                <span
                  className={cn(
                    "absolute top-3 left-3 rounded-pill bg-white/90 px-2.5 py-1 text-[11px] font-bold",
                    palette.text,
                  )}
                >
                  {play.channel}
                </span>
                <span
                  className="absolute right-3 bottom-3 rounded-lg bg-white/90 px-2 py-1 font-display text-[12px] font-bold text-slate-900"
                  aria-hidden="true"
                >
                  {String(i + 1).padStart(2, "0")}
                </span>
              </div>
              <div className="flex flex-1 flex-col p-5">
                <h3 className="font-display text-[18px] leading-6 font-bold text-foreground">
                  {play.title}
                </h3>
                <p className="mt-2 flex-1 text-[14px] leading-6 text-text-secondary">{play.body}</p>
                <p className="mt-4 rounded-xl bg-muted px-3 py-2.5 text-[13px] leading-5 text-foreground">
                  {play.sample}
                </p>
              </div>
            </article>
          </Reveal>
        ))}
      </div>
    );
  } else if (layout.plays === "list") {
    // A quiet stacked list, numbered, like a clinic's notice.
    body = (
      <div className="mx-auto max-w-3xl divide-y divide-border rounded-3xl border border-border bg-card">
        {items.map((play, i) => (
          <Reveal key={play.title}>
            <article className="grid gap-4 p-6 sm:grid-cols-[3rem_minmax(0,1fr)] sm:p-7">
              <span
                className={cn(
                  "grid size-10 place-items-center rounded-xl font-display text-[15px] font-extrabold",
                  palette.tile,
                )}
                aria-hidden="true"
              >
                {i + 1}
              </span>
              <div>
                <div className="flex flex-wrap items-center gap-3">
                  <h3 className="font-display text-[19px] leading-6 font-bold text-foreground">
                    {play.title}
                  </h3>
                  <Chip slug={slug}>{play.channel}</Chip>
                </div>
                <p className="mt-2 text-[14.5px] leading-6 text-text-secondary">{play.body}</p>
                <p
                  className={cn(
                    "mt-3 border-l-2 pl-3 text-[13.5px] leading-6 text-foreground/80",
                    palette.text.replace("text-", "border-"),
                  )}
                >
                  {play.sample}
                </p>
              </div>
            </article>
          </Reveal>
        ))}
      </div>
    );
  } else if (layout.plays === "tiles") {
    // Four compact dark tiles, big numerals, gym-poster feel.
    body = (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((play, i) => (
          <Reveal key={play.title}>
            <article className="relative flex h-full flex-col overflow-hidden rounded-3xl bg-[#0a0f1c] p-6 text-white ring-1 ring-white/10">
              <span
                aria-hidden="true"
                className={cn(
                  "absolute -top-6 -right-4 font-display text-[120px] leading-none font-black opacity-15",
                  palette.text.replace("dark:", "").replace("-700", "-400"),
                )}
              >
                {i + 1}
              </span>
              <span className="relative inline-flex w-fit rounded-pill bg-white/10 px-2.5 py-1 text-[11px] font-bold tracking-wider uppercase">
                {play.channel}
              </span>
              <h3 className="relative mt-5 font-display text-[19px] leading-6 font-bold">
                {play.title}
              </h3>
              <p className="relative mt-2 flex-1 text-[13.5px] leading-6 text-white/70">
                {play.body}
              </p>
              <p className="relative mt-4 rounded-xl bg-white/[0.07] px-3 py-2.5 font-mono text-[12px] leading-5 text-white/85">
                {play.sample}
              </p>
            </article>
          </Reveal>
        ))}
      </div>
    );
  } else {
    // Flashcards: question on the front (title), the sample underneath on a ruled card.
    body = (
      <div className="grid gap-5 sm:grid-cols-2">
        {items.map((play, i) => (
          <Reveal key={play.title}>
            <article className="relative h-full">
              <span
                aria-hidden="true"
                className={cn(
                  "absolute inset-0 translate-x-2 translate-y-2 rounded-3xl bg-linear-to-br opacity-70 dark:from-white/[0.05] dark:to-transparent",
                  palette.wash,
                )}
              />
              <div className="relative flex h-full flex-col rounded-3xl border border-border bg-card p-6">
                <div className="flex items-center justify-between">
                  <Chip slug={slug}>{play.channel}</Chip>
                  <span
                    className={cn("font-display text-[13px] font-bold", palette.text)}
                    aria-hidden="true"
                  >
                    {String(i + 1).padStart(2, "0")}
                  </span>
                </div>
                <h3 className="mt-4 font-display text-[21px] leading-7 font-bold text-foreground">
                  {play.title}
                </h3>
                <p className="mt-2 text-[14.5px] leading-6 text-text-secondary">{play.body}</p>
                <p className="mt-5 rounded-xl bg-[linear-gradient(to_bottom,transparent_27px,rgb(15_23_42/0.08)_28px)] bg-size-[100%_28px] px-4 py-0.5 text-[14px] leading-7 text-foreground dark:bg-[linear-gradient(to_bottom,transparent_27px,rgb(255_255_255/0.1)_28px)]">
                  {play.sample}
                </p>
              </div>
            </article>
          </Reveal>
        ))}
      </div>
    );
  }

  return (
    <section aria-labelledby="industry-plays-title" className={SECTION}>
      <Heading
        id="industry-plays-title"
        slug={slug}
        {...copy}
        align={layout.plays === "menu" || layout.plays === "list" ? "center" : "left"}
      />
      <Artefact slug={slug} section="plays" className="mt-12 lg:max-w-3xl" />
      <Reveal group step={0.07} className="mt-12">
        {body}
      </Reveal>
    </section>
  );
}

/* ---------------------------------------------------------------- rhythm */

export function RhythmSection({ slug }: { slug: IndustrySlug }) {
  const copy = industriesCopy.industries[slug].rhythm;
  const layout = INDUSTRY_LAYOUTS[slug];
  const palette = INDUSTRY_PALETTES[slug];
  const stages = copy.stages;

  let body: ReactNode;
  if (layout.rhythm === "seasons") {
    // Four seasons as a wide horizontal strip with a tinted gradient across it.
    body = (
      <div
        role="list"
        className={cn(
          "grid overflow-hidden rounded-3xl border border-border bg-linear-to-r sm:grid-cols-2 lg:grid-cols-4 dark:from-white/[0.03] dark:to-transparent",
          palette.wash,
        )}
      >
        {stages.map((s, i) => (
          <Reveal
            key={s.label}
            role="listitem"
            className="border-b border-border p-6 last:border-b-0 sm:border-r lg:border-b-0 lg:last:border-r-0"
          >
            <span
              className={cn(
                "font-display text-[40px] leading-none font-black opacity-20",
                palette.text,
              )}
              aria-hidden="true"
            >
              {String(i + 1).padStart(2, "0")}
            </span>
            <p className="mt-3 font-display text-[20px] leading-7 font-extrabold text-foreground">
              {s.label}
            </p>
            <p className="mt-1 text-[14px] leading-6 text-text-secondary">{s.detail}</p>
          </Reveal>
        ))}
      </div>
    );
  } else if (layout.rhythm === "chain") {
    body = (
      <div
        role="list"
        className="relative ml-4 flex max-w-2xl flex-col gap-6 border-l-2 border-dashed border-border pl-8"
      >
        {stages.map((s, i) => (
          <Reveal key={s.label} role="listitem" className="relative">
            <span
              aria-hidden="true"
              className={cn(
                "absolute top-1.5 -left-[2.6rem] grid size-6 place-items-center rounded-full text-[11px] font-extrabold ring-4 ring-background",
                palette.tile,
              )}
            >
              {i + 1}
            </span>
            <div className="rounded-2xl border border-border bg-card px-5 py-4">
              <p className="font-display text-[17px] leading-6 font-bold text-foreground">
                {s.label}
              </p>
              <p className="mt-1 text-[14px] leading-6 text-text-secondary">{s.detail}</p>
            </div>
          </Reveal>
        ))}
      </div>
    );
  } else if (layout.rhythm === "months") {
    // A twelve-month wall; the stages light up the months they cover.
    const stageFor = (m: string) => stages.find((st) => coversMonth(MONTHS, st.label, m));
    body = (
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
        {MONTHS.map((m) => {
          const s = stageFor(m);
          return (
            <Reveal key={m} className="h-full">
              <div
                className={cn(
                  "flex min-h-32 flex-col rounded-2xl border p-4",
                  s
                    ? cn(
                        "border-transparent bg-linear-to-br shadow-sm ring-1 ring-black/5 dark:from-white/[0.06] dark:to-transparent dark:ring-white/10",
                        palette.wash,
                      )
                    : "border-dashed border-border",
                )}
              >
                <span
                  className={cn(
                    "font-display text-[15px] font-extrabold",
                    s ? "text-foreground" : "text-text-tertiary",
                  )}
                >
                  {m}
                </span>
                {s ? (
                  <span className="mt-2 text-[12.5px] leading-5 text-text-secondary">
                    {s.detail}
                  </span>
                ) : null}
              </div>
            </Reveal>
          );
        })}
        <ol className="sr-only">
          {stages.map((s) => (
            <li key={s.label}>
              {s.label}: {s.detail}
            </li>
          ))}
        </ol>
      </div>
    );
  } else if (layout.rhythm === "stepper") {
    // A horizontal stepper with the artefact (the reminder slip) underneath.
    body = (
      <div>
        <div role="list" className="relative grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          <span
            aria-hidden="true"
            className="absolute top-5 right-[12%] left-[12%] hidden border-t-2 border-dashed border-border lg:block"
          />
          {stages.map((s, i) => (
            <Reveal key={s.label} role="listitem" className="relative text-center">
              <span
                aria-hidden="true"
                className={cn(
                  "relative z-10 mx-auto grid size-10 place-items-center rounded-full text-[13px] font-extrabold ring-8 ring-background",
                  palette.tile,
                )}
              >
                {i + 1}
              </span>
              <p className="mt-4 font-display text-[18px] leading-6 font-bold text-foreground">
                {s.label}
              </p>
              <p className="mt-1 text-[14px] leading-6 text-text-secondary">{s.detail}</p>
            </Reveal>
          ))}
        </div>
        <Artefact slug={slug} section="rhythm" className="mt-14" />
      </div>
    );
  } else if (layout.rhythm === "sets") {
    // Sets: big numerals on dark tiles, the membership card beside them.
    body = (
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] lg:items-start">
        <div role="list" className="grid gap-3 sm:grid-cols-2">
          {stages.map((s, i) => (
            <Reveal key={s.label} role="listitem">
              <div className="flex h-full gap-4 rounded-2xl border border-border bg-card p-5">
                <span
                  className={cn("font-display text-[44px] leading-none font-black", palette.text)}
                  aria-hidden="true"
                >
                  {i + 1}
                </span>
                <div>
                  <p className="font-display text-[17px] leading-6 font-bold text-foreground">
                    {s.label}
                  </p>
                  <p className="mt-1 text-[13.5px] leading-5 text-text-secondary">{s.detail}</p>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
        <div className="lg:sticky lg:top-28">
          <Artefact slug={slug} section="rhythm" />
        </div>
      </div>
    );
  } else {
    // A notebook page: ruled lines, each stage a numbered line.
    body = (
      <div className="mx-auto max-w-2xl rounded-3xl border border-border bg-card p-6 sm:p-10">
        <div role="list" className="flex flex-col divide-y divide-border/70">
          {stages.map((s, i) => (
            <Reveal
              key={s.label}
              role="listitem"
              className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-3 py-4"
            >
              <span
                className={cn(
                  "font-serif-accent text-[26px] leading-7 font-semibold italic",
                  palette.text,
                )}
                aria-hidden="true"
              >
                {i + 1}.
              </span>
              <div>
                <p className="font-display text-[18px] leading-7 font-bold text-foreground">
                  {s.label}
                </p>
                <p className="mt-0.5 text-[14.5px] leading-6 text-text-secondary">{s.detail}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    );
  }

  return (
    <section aria-labelledby="industry-rhythm-title" className={SECTION}>
      <Heading
        id="industry-rhythm-title"
        slug={slug}
        {...copy}
        align={layout.rhythm === "stepper" || layout.rhythm === "notebook" ? "center" : "left"}
      />
      <Reveal group step={0.06} className="mt-12">
        {body}
      </Reveal>
      <Reveal
        className={cn(
          "text-text-tertiary mt-6 max-w-2xl text-[14px] leading-6",
          (layout.rhythm === "stepper" || layout.rhythm === "notebook") && "mx-auto text-center",
        )}
      >
        <p>{copy.note}</p>
      </Reveal>
    </section>
  );
}

/* --------------------------------------------------------------- honesty */

export function HonestyStrip({ slug }: { slug: IndustrySlug }) {
  const copy = industriesCopy.industries[slug].honesty;
  const layout = INDUSTRY_LAYOUTS[slug];
  const palette = INDUSTRY_PALETTES[slug];

  const features = (
    <ul className={cn("flex flex-wrap gap-2", layout.honesty === "rules" && "justify-center")}>
      {SHARED.features.map((f) => (
        <li key={f.href}>
          <Link
            href={f.href as Route}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-pill border border-border bg-card px-3.5 py-2 text-[13px] font-semibold text-foreground transition hover:bg-muted focus-visible:ring-2 focus-visible:outline-none",
              palette.ring,
            )}
          >
            {f.label}
            <ArrowRight className="text-text-tertiary size-3.5" aria-hidden="true" />
          </Link>
        </li>
      ))}
    </ul>
  );

  if (layout.honesty === "rules") {
    // Up front and large: three rules, one per line, nothing else around them.
    return (
      <section aria-labelledby="industry-honesty-title" className={SECTION}>
        <Reveal className="mx-auto max-w-3xl text-center">
          <h2
            id="industry-honesty-title"
            className={cn(
              "inline-flex items-center gap-2 rounded-pill px-3.5 py-1.5 text-[12px] font-bold tracking-wider uppercase",
              palette.soft,
            )}
          >
            <ShieldCheck className="size-4" aria-hidden="true" />
            {copy.title}
          </h2>
          <ol className="mt-8 flex flex-col gap-5">
            {copy.items.map((item, i) => (
              <li
                key={item}
                className="font-display text-[22px] leading-8 font-extrabold tracking-[-0.01em] text-balance text-foreground sm:text-[28px] sm:leading-9"
              >
                <span
                  className={cn("mr-3 font-serif-accent italic", palette.text)}
                  aria-hidden="true"
                >
                  {i + 1}
                </span>
                {item}
              </li>
            ))}
          </ol>
          <p className="text-text-tertiary mt-10 text-[12px] font-bold tracking-wider uppercase">
            {SHARED.featuresLabel}
          </p>
          <div className="mt-3">{features}</div>
        </Reveal>
      </section>
    );
  }

  if (layout.honesty === "bar") {
    // One tinted bar: title, three short lines across, chips on the right.
    return (
      <section aria-labelledby="industry-honesty-title" className={SECTION}>
        <Reveal
          className={cn(
            "rounded-3xl border border-border bg-linear-to-r p-6 lg:p-8 dark:from-white/[0.04] dark:to-transparent",
            palette.wash,
          )}
        >
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <h2
              id="industry-honesty-title"
              className="inline-flex shrink-0 items-center gap-2 font-display text-[20px] leading-7 font-extrabold text-foreground"
            >
              <ShieldCheck className={cn("size-5", palette.text)} aria-hidden="true" />
              {copy.title}
            </h2>
            <ul className="grid flex-1 gap-3 sm:grid-cols-3 lg:max-w-3xl">
              {copy.items.map((item) => (
                <li key={item} className="text-[13.5px] leading-6 text-foreground/85">
                  {item}
                </li>
              ))}
            </ul>
          </div>
          <div className="mt-6 border-t border-black/5 pt-5 dark:border-white/10">{features}</div>
        </Reveal>
      </section>
    );
  }

  return (
    <section aria-labelledby="industry-honesty-title" className={SECTION}>
      <Reveal className="grid gap-8 rounded-3xl border border-border bg-card p-7 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] lg:p-10">
        <div>
          <h2
            id="industry-honesty-title"
            className="inline-flex items-center gap-2 font-display text-[22px] leading-7 font-extrabold text-foreground"
          >
            <ShieldCheck className={cn("size-5", palette.text)} aria-hidden="true" />
            {copy.title}
          </h2>
          <ul className="mt-5 grid gap-3 sm:grid-cols-3">
            {copy.items.map((item) => (
              <li
                key={item}
                className="rounded-2xl border border-border p-4 text-[14px] leading-6 text-text-secondary"
              >
                {item}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="text-text-tertiary text-[12px] font-bold tracking-wider uppercase">
            {SHARED.featuresLabel}
          </p>
          <div className="mt-3">{features}</div>
        </div>
      </Reveal>
    </section>
  );
}

/* ------------------------------------------------------------------- faq */

export function IndustryFaqSection({ slug }: { slug: IndustrySlug }) {
  const copy = industriesCopy.industries[slug].faq;
  const layout = INDUSTRY_LAYOUTS[slug];
  const palette = INDUSTRY_PALETTES[slug];
  const single = layout.faqColumns === 1;
  return (
    <section aria-labelledby="industry-faq-title" className={SECTION}>
      <Heading
        id="industry-faq-title"
        slug={slug}
        eyebrow={copy.eyebrow}
        title={copy.title}
        accent={copy.accent}
        align={single ? "center" : "left"}
      />
      <Reveal
        group
        step={0.05}
        className={cn(
          "mt-10 grid gap-3",
          single ? "mx-auto max-w-3xl" : "md:grid-cols-2 md:items-start",
        )}
      >
        {copy.items.map((item) => (
          <Reveal key={item.q}>
            <details
              className={cn(
                "group rounded-2xl border border-border bg-card transition-colors duration-200",
                palette.border,
              )}
            >
              <summary
                className={cn(
                  "flex cursor-pointer list-none items-start gap-3 rounded-2xl px-5 py-4 text-[15.5px] leading-6 font-semibold text-foreground focus-visible:ring-2 focus-visible:outline-none [&::-webkit-details-marker]:hidden",
                  palette.ring,
                )}
              >
                <span className="flex-1">{item.q}</span>
                <span
                  aria-hidden="true"
                  className={cn(
                    "mt-0.5 grid size-7 shrink-0 place-items-center rounded-full transition-transform duration-250 ease-expo group-open:rotate-45",
                    palette.soft,
                  )}
                >
                  <Plus className="size-4" />
                </span>
              </summary>
              <p className="px-5 pb-5 text-[14.5px] leading-7 text-text-secondary">{item.a}</p>
            </details>
          </Reveal>
        ))}
      </Reveal>
    </section>
  );
}

export function industryFaqJsonLd(slug: IndustrySlug) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: industriesCopy.industries[slug].faq.items.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };
}

/* ---------------------------------------------------------------- others */

export function OtherIndustries({ current }: { current: IndustrySlug }) {
  const others = INDUSTRY_SLUGS.filter((s) => s !== current);
  return (
    <section aria-labelledby="industry-others-title" className={SECTION}>
      <Heading
        id="industry-others-title"
        slug={current}
        eyebrow={SHARED.othersEyebrow}
        title={SHARED.othersTitle}
        accent={SHARED.othersAccent}
        subtitle={SHARED.othersSubtitle}
        align="center"
      />
      <Reveal
        group
        step={0.05}
        role="list"
        className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-5"
      >
        {others.map((slug) => {
          const Icon = INDUSTRY_ICONS[slug];
          const palette = INDUSTRY_PALETTES[slug];
          const c = industriesCopy.industries[slug];
          return (
            <Reveal key={slug} role="listitem">
              <Link
                href={`/industries/${slug}` as Route}
                className={cn(
                  "group flex h-full flex-col rounded-2xl border border-border bg-linear-to-br p-5 text-foreground transition hover:-translate-y-0.5 hover:shadow-lg focus-visible:ring-2 focus-visible:outline-none dark:from-white/[0.03] dark:to-transparent",
                  palette.wash,
                  palette.ring,
                )}
              >
                <span className={cn("grid size-10 place-items-center rounded-xl", palette.tile)}>
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <span className="mt-4 font-display text-[17px] leading-6 font-bold">{c.name}</span>
                <span className="mt-1 flex-1 text-[13px] leading-5 text-text-secondary">
                  {c.short}
                </span>
                <ArrowUpRight
                  className={cn(
                    "mt-3 size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5",
                    palette.text,
                  )}
                  aria-hidden="true"
                />
              </Link>
            </Reveal>
          );
        })}
      </Reveal>
      <Reveal className="mt-6 text-center">
        <Link
          href="/industries"
          className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-foreground underline-offset-4 hover:underline"
        >
          {SHARED.othersAll}
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </Reveal>
    </section>
  );
}

/** Renders the page's sections in the order its layout lists them. */
/** A photograph between the hero and the first section. Nothing renders for a trade without one yet. */
export function IndustryPhoto({ slug }: { slug: IndustrySlug }) {
  const src = INDUSTRY_PHOTOS[slug];
  // `satisfies` keeps each trade's literal type, so widen to the interface for the optional field.
  const photo = (industriesCopy.industries[slug] as IndustryCopy).photo;
  if (!src || !photo) return null;
  const palette = INDUSTRY_PALETTES[slug];
  return (
    <div className="mx-auto max-w-400 px-4 pt-16 lg:w-[92%] lg:px-0 lg:pt-20">
      <Reveal variant="scale">
        <figure className="overflow-hidden rounded-3xl border border-border bg-card">
          <Image
            src={src}
            alt={photo.alt}
            width={1536}
            height={1024}
            sizes="(min-width: 1024px) 92vw, 100vw"
            className="aspect-4/3 w-full object-cover sm:aspect-21/9"
          />
          <figcaption className="flex items-center gap-3 px-5 py-4 text-[14px] leading-6 text-text-secondary">
            <span aria-hidden="true" className={cn("size-2 shrink-0 rounded-full", palette.dot)} />
            {photo.caption}
          </figcaption>
        </figure>
      </Reveal>
    </div>
  );
}

export function IndustryBody({ slug }: { slug: IndustrySlug }) {
  const map: Record<SectionKey, ReactNode> = {
    week: <WeekSection key="week" slug={slug} />,
    plays: <PlaysSection key="plays" slug={slug} />,
    rhythm: <RhythmSection key="rhythm" slug={slug} />,
    honesty: <HonestyStrip key="honesty" slug={slug} />,
    faq: <IndustryFaqSection key="faq" slug={slug} />,
    others: <OtherIndustries key="others" current={slug} />,
  };
  return (
    <>
      <IndustryPhoto slug={slug} />
      {INDUSTRY_LAYOUTS[slug].order.map((key) => map[key])}
    </>
  );
}
