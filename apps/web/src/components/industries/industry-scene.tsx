"use client";

import dynamic from "next/dynamic";

import { cn } from "@/lib/utils";

import type { SceneKind } from "./three-scene";

// three.js is ~600 KB; load it only on these pages, and only in the browser.
const ThreeScene = dynamic(() => import("./three-scene").then((m) => m.ThreeScene), {
  ssr: false,
  loading: () => null,
});

/** The hero's 3D object, in a fixed-ratio box so the layout never shifts while it loads. */
export function IndustryScene({
  kind,
  label,
  className,
}: {
  kind: SceneKind;
  label: string;
  className?: string;
}) {
  return (
    <div className={cn("relative aspect-square w-full", className)}>
      <ThreeScene kind={kind} label={label} />
    </div>
  );
}
