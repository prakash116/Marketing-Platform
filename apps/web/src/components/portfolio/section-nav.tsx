"use client";

import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

import { navCopy } from "./copy";
import { SECTION_LABELS, sectionId } from "./sections";

import type { PublicPortfolioSectionKey } from "@aurevia/shared";

export interface SectionNavProps {
  /** The sections the page actually rendered, in order. */
  sections: PublicPortfolioSectionKey[];
}

/**
 * Sticky "On this page" bar. Hidden until the hero has scrolled out of view (a sentinel the
 * page places right under the hero), then pinned to the top. Scroll-spy highlights the
 * section whose heading is nearest the top; clicks scroll smoothly (instantly under
 * reduced motion, via the global `scroll-behavior` rule). On phones the links scroll
 * horizontally rather than wrap.
 */
export function SectionNav({ sections }: SectionNavProps) {
  const [visible, setVisible] = useState(false);
  const [active, setActive] = useState<PublicPortfolioSectionKey | null>(sections[0] ?? null);
  const listRef = useRef<HTMLUListElement>(null);

  // Show the bar once the sentinel (bottom of the hero) leaves the viewport.
  useEffect(() => {
    const sentinel = document.getElementById("portfolio-nav-sentinel");
    if (!sentinel) return;
    const observer = new IntersectionObserver(
      ([entry]) => setVisible(!(entry?.isIntersecting ?? true)),
      {
        rootMargin: "0px",
      },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, []);

  // Scroll-spy: the last section whose top has passed the nav line wins.
  useEffect(() => {
    const elements = sections
      .map((key) => document.getElementById(sectionId(key)))
      .filter((el): el is HTMLElement => el !== null);
    if (elements.length === 0) return;
    const passed = new Map<string, boolean>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          passed.set(entry.target.id, entry.boundingClientRect.top <= 96);
        }
        let current: PublicPortfolioSectionKey | null = null;
        for (const key of sections) {
          if (passed.get(sectionId(key))) current = key;
        }
        setActive(current ?? sections[0] ?? null);
      },
      { rootMargin: "-96px 0px -60% 0px", threshold: [0, 1] },
    );
    for (const el of elements) observer.observe(el);
    return () => observer.disconnect();
  }, [sections]);

  // Keep the active link in view inside the horizontal strip on phones.
  useEffect(() => {
    if (!active || !listRef.current) return;
    const link = listRef.current.querySelector<HTMLElement>(`[data-key="${active}"]`);
    link?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [active]);

  if (sections.length === 0) return null;

  return (
    <nav
      aria-label={navCopy.label}
      data-visible={visible}
      className={cn(
        "sticky top-0 z-20 -mx-4 border-b border-border bg-background/90 backdrop-blur transition-[opacity,translate] duration-200 sm:-mx-6",
        visible ? "translate-y-0 opacity-100" : "pointer-events-none -translate-y-2 opacity-0",
      )}
    >
      <ul
        ref={listRef}
        className="mx-auto flex max-w-5xl [scrollbar-width:none] gap-1 overflow-x-auto px-4 py-2 sm:px-6 [&::-webkit-scrollbar]:hidden"
      >
        {sections.map((key) => {
          const isActive = key === active;
          return (
            <li key={key} className="shrink-0">
              <a
                href={`#${sectionId(key)}`}
                data-key={key}
                aria-current={isActive ? "location" : undefined}
                className={cn(
                  "relative inline-flex min-h-10 items-center rounded-full px-3.5 text-[13px] font-semibold transition-colors",
                  isActive
                    ? "bg-primary-soft text-primary-soft-foreground"
                    : "text-text-secondary hover:bg-muted hover:text-foreground",
                )}
              >
                {SECTION_LABELS[key]}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
