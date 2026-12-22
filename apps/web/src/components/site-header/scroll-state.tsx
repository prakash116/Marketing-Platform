"use client";

import { useSyncExternalStore, type ComponentPropsWithoutRef } from "react";

import { cn } from "@/lib/utils";

const SCROLL_THRESHOLD = 8;

function subscribe(onChange: () => void) {
  window.addEventListener("scroll", onChange, { passive: true });
  return () => {
    window.removeEventListener("scroll", onChange);
  };
}

const getScrolled = () => window.scrollY > SCROLL_THRESHOLD;
const getServerScrolled = () => false;

/**
 * The `<header>` element of the site header. Adds `data-scrolled` once the page
 * scrolls past 8px. The header is always solid; the hero starts below it.
 */
export function ScrollStateHeader({ className, ...props }: ComponentPropsWithoutRef<"header">) {
  const scrolled = useSyncExternalStore(subscribe, getScrolled, getServerScrolled);

  return (
    <header
      data-scrolled={scrolled || undefined}
      className={cn("transition-[background-color] duration-200 ease-out-soft", className)}
      {...props}
    />
  );
}
