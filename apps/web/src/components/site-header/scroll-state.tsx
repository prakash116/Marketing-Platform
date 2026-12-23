"use client";

import { useSyncExternalStore, type ComponentPropsWithoutRef } from "react";

import { cn } from "@/lib/utils";

const SCROLL_THRESHOLD = 8;
/** Below this the header never hides, so the top of a page always keeps its navigation. */
const HIDE_AFTER = 160;
/** Ignore tiny jitters (trackpad bounce, address-bar resize) when deciding the direction. */
const DIRECTION_SLACK = 6;

const SCROLLED = 1;
const HIDDEN = 2;

let lastY = 0;
let hidden = false;

function track() {
  const y = window.scrollY;
  const delta = y - lastY;
  if (y < HIDE_AFTER) hidden = false;
  else if (delta > DIRECTION_SLACK) hidden = true;
  else if (delta < -DIRECTION_SLACK) hidden = false;
  const moved = Math.abs(delta) > DIRECTION_SLACK;
  if (moved || y < HIDE_AFTER) lastY = y;
}

function subscribe(onChange: () => void) {
  lastY = window.scrollY;
  const onScroll = () => {
    track();
    onChange();
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  return () => {
    window.removeEventListener("scroll", onScroll);
  };
}

const getState = () => (window.scrollY > SCROLL_THRESHOLD ? SCROLLED : 0) | (hidden ? HIDDEN : 0);
const getServerState = () => 0;

/**
 * The `<header>` element of the site header. Adds `data-scrolled` once the page scrolls past
 * 8px, and `data-hidden` while the visitor scrolls down past 160px; scrolling up any distance
 * brings it back. Keyboard focus inside the header always reveals it.
 */
export function ScrollStateHeader({ className, ...props }: ComponentPropsWithoutRef<"header">) {
  const state = useSyncExternalStore(subscribe, getState, getServerState);

  return (
    <header
      data-scrolled={(state & SCROLLED) !== 0 || undefined}
      data-hidden={(state & HIDDEN) !== 0 || undefined}
      className={cn(
        "transition-[background-color,box-shadow,border-color,transform] duration-300 ease-out-soft",
        "data-hidden:-translate-y-full data-hidden:shadow-none data-hidden:focus-within:translate-y-0 motion-reduce:transition-none",
        className,
      )}
      {...props}
    />
  );
}
