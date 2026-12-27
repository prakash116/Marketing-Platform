"use client";

import { Plus, Search, X } from "lucide-react";
import { useDeferredValue, useId, useMemo, useState } from "react";

import { cn } from "@/lib/utils";

import { type HelpTopicId, helpCopy as copy } from "./copy";

const TOPIC_TONES: Record<HelpTopicId, string> = {
  start: "bg-emerald-500",
  business: "bg-violet-500",
  creators: "bg-pink-500",
  payments: "bg-amber-500",
  account: "bg-sky-500",
};

function matches(text: string, words: string[]) {
  const hay = text.toLowerCase();
  return words.every((w) => hay.includes(w));
}

/**
 * The whole help centre is one client component: a search box, a topic rail,
 * and the questions as native <details>. Filtering is a plain string match on
 * the question and answer, so it works offline and needs no index.
 */
export function HelpSearch() {
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState<HelpTopicId | "all">("all");
  const deferred = useDeferredValue(query);
  const inputId = useId();
  const words = deferred.toLowerCase().trim().split(/\s+/).filter(Boolean);

  const visible = useMemo(
    () =>
      copy.topics
        .filter((t) => topic === "all" || t.id === topic)
        .map((t) => ({
          ...t,
          items: t.items.filter((i) => words.length === 0 || matches(`${i.q} ${i.a}`, words)),
        }))
        .filter((t) => t.items.length > 0),
    [topic, words],
  );
  const count = visible.reduce((n, t) => n + t.items.length, 0);

  return (
    <div className="mx-auto max-w-400 px-4 lg:w-[92%] lg:px-0">
      <div className="relative mx-auto max-w-2xl">
        <label htmlFor={inputId} className="sr-only">
          {copy.hero.searchLabel}
        </label>
        <Search
          className="pointer-events-none absolute top-1/2 left-5 size-5 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <input
          id={inputId}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={copy.hero.searchPlaceholder}
          autoComplete="off"
          className="h-14 w-full rounded-pill border border-border bg-card pr-24 pl-13 text-[16px] text-foreground shadow-[0_20px_40px_-24px_rgb(15_23_42/0.4)] outline-none placeholder:text-muted-foreground focus:border-accent-500 focus:ring-3 focus:ring-accent-500/15"
        />
        <span
          className="absolute top-1/2 right-5 -translate-y-1/2 text-[13px] font-semibold text-muted-foreground"
          aria-live="polite"
        >
          {query ? (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="inline-flex items-center gap-1 rounded-pill px-2 py-1 hover:bg-muted"
            >
              <X className="size-3.5" aria-hidden="true" />
              {copy.hero.clear}
            </button>
          ) : null}
          <span className="sr-only">{copy.hero.results(count)}</span>
        </span>
      </div>

      <div className="mt-12 grid gap-10 lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-14">
        <nav aria-label={copy.topicsLabel} className="lg:sticky lg:top-28 lg:self-start">
          <ul className="flex gap-2 overflow-x-auto pb-2 lg:flex-col lg:gap-1 lg:overflow-visible lg:pb-0">
            <TopicButton
              active={topic === "all"}
              onClick={() => setTopic("all")}
              label={copy.allTopics}
            />
            {copy.topics.map((t) => (
              <TopicButton
                key={t.id}
                active={topic === t.id}
                onClick={() => setTopic(t.id)}
                label={t.title}
                dot={TOPIC_TONES[t.id]}
              />
            ))}
          </ul>
          <p className="mt-4 hidden text-[13px] text-muted-foreground lg:block" aria-hidden="true">
            {copy.hero.results(count)}
          </p>
        </nav>

        <div className="flex min-w-0 flex-col gap-12">
          {visible.length === 0 ? (
            <p
              role="status"
              className="rounded-2xl border border-dashed border-border px-6 py-10 text-center text-[15px] text-text-secondary"
            >
              {copy.hero.noResults}
            </p>
          ) : (
            visible.map((t) => (
              <section key={t.id} aria-labelledby={`help-${t.id}`}>
                <div className="flex items-baseline gap-3">
                  <span
                    aria-hidden="true"
                    className={cn("size-2.5 rounded-full", TOPIC_TONES[t.id])}
                  />
                  <h2
                    id={`help-${t.id}`}
                    className="font-display text-[22px] font-extrabold tracking-[-0.02em] text-foreground"
                  >
                    {t.title}
                  </h2>
                  <span className="text-[13px] text-muted-foreground">{t.blurb}</span>
                </div>
                <div className="mt-4 divide-y divide-border rounded-2xl border border-border bg-card">
                  {t.items.map((item) => (
                    <details
                      key={item.q}
                      className="group px-5"
                      open={words.length > 0 || undefined}
                    >
                      <summary className="flex cursor-pointer list-none items-center gap-4 py-4 text-[15.5px] leading-6 font-semibold text-foreground focus-visible:ring-2 focus-visible:ring-accent-600 focus-visible:outline-none [&::-webkit-details-marker]:hidden">
                        <span className="flex-1">{item.q}</span>
                        <Plus
                          aria-hidden="true"
                          className="size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-open:rotate-45"
                        />
                      </summary>
                      <p className="pb-5 text-[15px] leading-7 text-text-secondary">{item.a}</p>
                    </details>
                  ))}
                </div>
              </section>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

function TopicButton({
  active,
  onClick,
  label,
  dot,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  dot?: string;
}) {
  return (
    <li className="shrink-0">
      <button
        type="button"
        onClick={onClick}
        aria-pressed={active}
        className={cn(
          "inline-flex h-10 w-full items-center gap-2.5 rounded-pill px-4 text-[14px] font-semibold transition-colors lg:justify-start lg:rounded-xl",
          active
            ? "bg-foreground text-background"
            : "text-text-secondary hover:bg-muted hover:text-foreground",
        )}
      >
        {dot ? (
          <span
            aria-hidden="true"
            className={cn("size-2 rounded-full", dot, active && "ring-2 ring-background/40")}
          />
        ) : null}
        {label}
      </button>
    </li>
  );
}
