"use client";

import { Check, Copy, Sparkles } from "lucide-react";
import { Fragment, useMemo, useState } from "react";

import { cn } from "@/lib/utils";

import {
  TEMPLATES,
  type Template,
  type TemplateChannel,
  type TemplateIndustry,
  templatesCopy as copy,
} from "./copy";

const CHANNEL_TONES: Record<TemplateChannel, string> = {
  whatsapp:
    "border-emerald-700/20 bg-emerald-50 text-emerald-900 dark:border-emerald-400/20 dark:bg-emerald-400/10 dark:text-emerald-200",
  caption:
    "border-pink-700/20 bg-pink-50 text-pink-900 dark:border-pink-400/20 dark:bg-pink-400/10 dark:text-pink-200",
  ad: "border-sky-700/20 bg-sky-50 text-sky-900 dark:border-sky-400/20 dark:bg-sky-400/10 dark:text-sky-200",
  review:
    "border-amber-700/20 bg-amber-50 text-amber-900 dark:border-amber-400/20 dark:bg-amber-400/10 dark:text-amber-200",
};

const CHANNELS = Object.keys(copy.channels) as TemplateChannel[];
const INDUSTRIES = (Object.keys(copy.industries) as TemplateIndustry[]).filter((i) => i !== "any");

/** The {blanks} in a template, in order, without duplicates. */
export function blanksOf(body: string): string[] {
  return Array.from(new Set(Array.from(body.matchAll(/\{([^}]+)\}/g), (m) => m[1] ?? "")));
}

export function filterTemplates(
  channel: TemplateChannel | "any",
  industry: TemplateIndustry | "any",
) {
  return TEMPLATES.filter(
    (t) =>
      (channel === "any" || t.channel === channel) &&
      (industry === "any" || t.industry === industry || t.industry === "any"),
  );
}

/**
 * A wall of index cards. Two rows of filter chips on top; each card shows the
 * message as it would look on a phone with the blanks highlighted, lists the
 * blanks underneath, and copies the raw text with one button.
 */
export function TemplateGallery() {
  const [channel, setChannel] = useState<TemplateChannel | "any">("any");
  const [industry, setIndustry] = useState<TemplateIndustry | "any">("any");
  const visible = useMemo(() => filterTemplates(channel, industry), [channel, industry]);

  return (
    <div className="mx-auto max-w-400 px-4 lg:w-[92%] lg:px-0">
      <div className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-4 sm:p-5">
        <FilterRow label={copy.filters.channelLabel}>
          <Chip active={channel === "any"} onClick={() => setChannel("any")}>
            {copy.filters.any}
          </Chip>
          {CHANNELS.map((c) => (
            <Chip key={c} active={channel === c} onClick={() => setChannel(c)}>
              {copy.channels[c].label}
            </Chip>
          ))}
        </FilterRow>
        <FilterRow label={copy.filters.industryLabel}>
          <Chip active={industry === "any"} onClick={() => setIndustry("any")}>
            {copy.filters.any}
          </Chip>
          {INDUSTRIES.map((i) => (
            <Chip key={i} active={industry === i} onClick={() => setIndustry(i)}>
              {copy.industries[i]}
            </Chip>
          ))}
        </FilterRow>
        <p
          className="flex items-center justify-between text-[13px] text-muted-foreground"
          aria-live="polite"
        >
          <span>{copy.hero.count(visible.length)}</span>
          {channel !== "any" || industry !== "any" ? (
            <button
              type="button"
              onClick={() => {
                setChannel("any");
                setIndustry("any");
              }}
              className="font-semibold text-foreground underline-offset-4 hover:underline"
            >
              {copy.filters.clear}
            </button>
          ) : null}
        </p>
      </div>

      {visible.length === 0 ? (
        <p
          role="status"
          className="mt-8 rounded-2xl border border-dashed border-border px-6 py-10 text-center text-[15px] text-text-secondary"
        >
          {copy.filters.empty}
        </p>
      ) : (
        <ul className="mt-8 columns-1 gap-5 sm:columns-2 xl:columns-3 [&>li]:mb-5 [&>li]:break-inside-avoid">
          {visible.map((t) => (
            <li key={t.id}>
              <TemplateCard template={t} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function FilterRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
      <span className="w-20 shrink-0 text-[12px] font-bold tracking-wider text-muted-foreground uppercase">
        {label}
      </span>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "inline-flex h-9 items-center rounded-pill border px-3.5 text-[13.5px] font-semibold transition-colors",
        active
          ? "border-foreground bg-foreground text-background"
          : "border-border bg-background text-text-secondary hover:border-border-strong hover:text-foreground",
      )}
    >
      {children}
    </button>
  );
}

function TemplateCard({ template: t }: { template: Template }) {
  const [copied, setCopied] = useState(false);
  const blanks = blanksOf(t.body);
  const [headline, ...rest] = t.channel === "ad" ? t.body.split("\n") : [null, t.body];

  async function copyText() {
    try {
      await navigator.clipboard.writeText(t.body);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard refused (insecure context or permission). The text is selectable on screen.
    }
  }

  return (
    <article
      aria-labelledby={`tpl-${t.id}`}
      className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 shadow-[0_18px_30px_-26px_rgb(15_23_42/0.5)]"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="flex flex-wrap items-center gap-1.5">
            <span
              className={cn(
                "inline-flex h-6 items-center rounded-pill border px-2 text-[11px] font-bold tracking-wider uppercase",
                CHANNEL_TONES[t.channel],
              )}
            >
              {copy.channels[t.channel].short}
            </span>
            <span className="inline-flex h-6 items-center rounded-pill border border-border px-2 text-[11px] font-semibold text-text-secondary">
              {copy.industries[t.industry]}
            </span>
            {t.festive ? (
              <span className="inline-flex h-6 items-center gap-1 rounded-pill bg-amber-100 px-2 text-[11px] font-bold text-amber-900 dark:bg-amber-400/15 dark:text-amber-200">
                <Sparkles className="size-3" aria-hidden="true" />
                {copy.card.festive}
              </span>
            ) : null}
          </p>
          <h2
            id={`tpl-${t.id}`}
            className="mt-2 font-display text-[17px] leading-6 font-bold text-foreground"
          >
            {t.title}
          </h2>
        </div>
        <button
          type="button"
          onClick={copyText}
          aria-label={`${copied ? copy.card.copied : copy.card.copy}: ${t.title}`}
          className={cn(
            "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-pill px-3 text-[13px] font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-accent-600 focus-visible:outline-none",
            copied
              ? "bg-success/15 text-success"
              : "bg-foreground text-background hover:opacity-90",
          )}
        >
          {copied ? (
            <Check className="size-3.5" aria-hidden="true" />
          ) : (
            <Copy className="size-3.5" aria-hidden="true" />
          )}
          {copied ? copy.card.copied : copy.card.copy}
        </button>
      </div>

      <div
        className={cn(
          "rounded-2xl px-4 py-3 text-[14.5px] leading-6 whitespace-pre-wrap text-foreground",
          t.channel === "whatsapp"
            ? "rounded-tl-sm bg-[#e7fbe1] dark:bg-emerald-400/10"
            : "bg-muted",
        )}
      >
        {headline ? (
          <>
            <p className="text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
              {copy.card.adHeadline}
            </p>
            <p className="font-semibold">
              <Highlighted text={headline} />
            </p>
            <p className="mt-2 text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
              {copy.card.adBody}
            </p>
          </>
        ) : null}
        <p>
          <Highlighted text={rest.join("\n")} />
        </p>
      </div>

      <p className="text-[12.5px] leading-5 text-muted-foreground">
        <span className="font-semibold text-text-secondary">{copy.card.blanksLabel}: </span>
        {blanks.join(", ")}
      </p>
    </article>
  );
}

/** Renders `{blank}` runs as marked spans so the eye finds them. */
function Highlighted({ text }: { text: string }) {
  const parts = text.split(/(\{[^}]+\})/g);
  return (
    <>
      {parts.map((part, i) =>
        part.startsWith("{") && part.endsWith("}") ? (
          <mark
            key={i}
            className="rounded bg-amber-200/70 px-1 text-foreground dark:bg-amber-400/25"
          >
            {part}
          </mark>
        ) : (
          <Fragment key={i}>{part}</Fragment>
        ),
      )}
    </>
  );
}
