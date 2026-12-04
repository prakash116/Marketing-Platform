"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";

import { cn } from "@/lib/utils";

import type { HoardingScene } from "./scene";

/** Phones keep the plain photo: three.js is not worth their data or battery. */
const SUPPORTED = "(min-width: 1024px) and (prefers-reduced-motion: no-preference)";

function subscribeSupported(onChange: () => void) {
  if (typeof window.matchMedia !== "function") return () => {};
  const query = window.matchMedia(SUPPORTED);
  query.addEventListener("change", onChange);
  return () => {
    query.removeEventListener("change", onChange);
  };
}

function getSupported() {
  if (typeof window.matchMedia !== "function") return false;
  const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } };
  return !connection?.saveData && window.matchMedia(SUPPORTED).matches;
}

export interface HeroHoardingProps {
  /** One photo per slide, in slide order. */
  photos: string[];
  active: number;
  /** True while the scene is on screen; the slide photos underneath can then hide. */
  ready: boolean;
  onReadyChange: (ready: boolean) => void;
  className?: string;
}

/**
 * Decorative 3D hoarding that shows the active slide's photo. Loaded after the page is
 * idle; until then, and wherever it cannot run, the ordinary slide photo stays.
 */
export function HeroHoarding({
  photos,
  active,
  ready,
  onReadyChange,
  className,
}: HeroHoardingProps) {
  const container = useRef<HTMLDivElement>(null);
  const scene = useRef<HoardingScene | null>(null);
  const latest = useRef({ photos, active });
  const supported = useSyncExternalStore(subscribeSupported, getSupported, () => false);

  useEffect(() => {
    latest.current = { photos, active };
    scene.current?.show(active);
  }, [photos, active]);

  useEffect(() => {
    const element = container.current;
    if (!supported || !element) return;
    const abort = new AbortController();
    const cancelled = () => abort.signal.aborted;

    const start = async () => {
      try {
        const { createHoarding } = await import("./scene");
        if (cancelled()) return;
        const created = await createHoarding(
          element,
          latest.current.photos,
          latest.current.active,
          () => {
            onReadyChange(false);
          },
        );
        if (cancelled()) {
          created.dispose();
          return;
        }
        scene.current = created;
        created.show(latest.current.active);
        onReadyChange(true);
      } catch {
        // No WebGL or a failed download: the slide photo is already there.
      }
    };
    const timer = window.setTimeout(() => void start(), 400);

    return () => {
      abort.abort();
      window.clearTimeout(timer);
      scene.current?.dispose();
      scene.current = null;
      onReadyChange(false);
    };
  }, [supported, onReadyChange]);

  return (
    <div
      ref={container}
      aria-hidden="true"
      className={cn(
        "pointer-events-none transition-opacity duration-700",
        ready ? "opacity-100" : "opacity-0",
        className,
      )}
    />
  );
}
