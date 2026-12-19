"use client";

import { useEffect } from "react";

/** How much of a `[data-reveal]` element must be visible before it plays. */
export const REVEAL_THRESHOLD = 0.15;

/**
 * Assigns a stagger delay (seconds) to each element revealed in one observer batch: the
 * n-th element inside the same `[data-reveal-group]` waits `n × step` on top of its own
 * `--reveal-delay`. Elements outside a group get no extra delay.
 */
export function staggerDelays(
  elements: HTMLElement[],
  groupOf: (el: HTMLElement) => HTMLElement | null,
  stepOf: (group: HTMLElement) => number,
): number[] {
  const seen = new Map<HTMLElement, number>();
  return elements.map((el) => {
    const group = groupOf(el);
    if (!group) return 0;
    const index = seen.get(group) ?? 0;
    seen.set(group, index + 1);
    return index * stepOf(group);
  });
}

/**
 * Mount once per page. Watches every `[data-reveal]` element with a single
 * IntersectionObserver and sets `data-in` the first time it is in view; the CSS does the
 * rest. Sections stream in after hydration on slow connections, so a MutationObserver
 * picks up `[data-reveal]` nodes that arrive later.
 */
export function RevealObserver() {
  useEffect(() => {
    const observed = new WeakSet<Element>();
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .map((entry) => entry.target as HTMLElement);
        const delays = staggerDelays(
          visible,
          (el) => el.parentElement?.closest<HTMLElement>("[data-reveal-group]") ?? null,
          (group) => Number(group.dataset.revealStep ?? 0),
        );
        visible.forEach((el, i) => {
          const delay = delays[i] ?? 0;
          if (delay) el.style.setProperty("--reveal-stagger", `${delay}s`);
          el.setAttribute("data-in", "");
          observer.unobserve(el);
        });
      },
      { threshold: REVEAL_THRESHOLD },
    );
    const scan = () => {
      document.querySelectorAll<HTMLElement>("[data-reveal]:not([data-in])").forEach((node) => {
        if (observed.has(node)) return;
        observed.add(node);
        observer.observe(node);
      });
    };
    scan();
    const mutations = new MutationObserver((records) => {
      if (records.some((record) => record.addedNodes.length > 0)) scan();
    });
    mutations.observe(document.body, { childList: true, subtree: true });
    return () => {
      mutations.disconnect();
      observer.disconnect();
    };
  }, []);
  return null;
}
