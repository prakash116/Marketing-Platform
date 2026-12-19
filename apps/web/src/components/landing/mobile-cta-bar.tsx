"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { landingCopy } from "@/app/(marketing)/copy";
import { authLinks } from "@/components/site-header/nav-config";
import { cn } from "@/lib/utils";

const copy = landingCopy.mobileBar;

/** The bar shows once the sentinel (placed right after the hero) has scrolled above the viewport. */
export function shouldShowBar(
  entry: Pick<IntersectionObserverEntry, "isIntersecting" | "boundingClientRect">,
) {
  return !entry.isIntersecting && entry.boundingClientRect.top < 0;
}

/**
 * Phone-only sticky "Start free" bar (hidden from `lg`). Renders a zero-height sentinel where it
 * is placed, so put it directly after the hero; the fixed bar slides up when that point passes.
 * `page.tsx` adds a spacer at the end of `<main>` so the bar never covers the last content.
 */
export function MobileCtaBar() {
  const sentinel = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const node = sentinel.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry) setShown(shouldShowBar(entry));
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <div ref={sentinel} aria-hidden="true" className="h-px w-full" />
      <div
        role="region"
        aria-label={copy.label}
        aria-hidden={!shown}
        className={cn(
          "fixed inset-x-0 bottom-0 z-40 flex items-center justify-between gap-3 border-t border-border bg-card/95 px-4 py-3 shadow-float backdrop-blur transition-transform duration-250 ease-expo lg:hidden",
          shown ? "translate-y-0" : "translate-y-full",
        )}
        style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
      >
        <p className="min-w-0 truncate text-[13px] text-text-secondary">{copy.text}</p>
        <Link
          href={authLinks.signup}
          tabIndex={shown ? 0 : -1}
          className="inline-flex h-11 shrink-0 items-center rounded-pill bg-foreground px-5 text-[14px] font-semibold text-background focus-visible:ring-2 focus-visible:ring-accent-600 focus-visible:outline-none"
        >
          {copy.cta}
        </Link>
      </div>
    </>
  );
}
