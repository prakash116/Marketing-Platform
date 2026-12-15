"use client";

import { m } from "motion/react";

import { hoverTilt } from "@/lib/motion";

import type { ReactNode } from "react";

/** Tilts and lifts its child on hover (the split-section mocks). Static under reduced motion. */
export function TiltOnHover({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <m.div whileHover={hoverTilt} className={className}>
      {children}
    </m.div>
  );
}
