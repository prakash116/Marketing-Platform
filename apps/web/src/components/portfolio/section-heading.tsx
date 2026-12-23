import { sectionId } from "./sections";

import type { PublicPortfolioSectionKey } from "@aurevia/shared";
import type { ReactNode } from "react";

/**
 * Section title with the id the renderer's `aria-labelledby` and the sticky nav expect.
 * A short gradient bar sits to the left of the title; `aside` renders as a soft pill.
 * The h2 holds only the title text so its accessible name stays exact.
 */
export function SectionHeading({
  sectionKey,
  children,
  aside,
}: {
  sectionKey: PublicPortfolioSectionKey;
  children: ReactNode;
  /** Right-aligned extra (a count, a link). */
  aside?: ReactNode;
}) {
  return (
    <div className="flex items-end justify-between gap-4">
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className="h-7 w-1.5 shrink-0 rounded-full bg-linear-to-b from-accent-500 via-violet-500 to-coral-500"
        />
        <h2
          id={`${sectionId(sectionKey)}-title`}
          className="font-display text-[24px] leading-8 font-extrabold tracking-[-0.02em] text-foreground sm:text-[28px]"
        >
          {children}
        </h2>
      </div>
      {aside ? (
        <div className="inline-flex items-center rounded-pill border border-border bg-card px-3 py-1 text-[13px] text-muted-foreground">
          {aside}
        </div>
      ) : null}
    </div>
  );
}
