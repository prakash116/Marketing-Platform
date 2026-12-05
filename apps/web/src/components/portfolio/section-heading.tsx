import { sectionId } from "./sections";

import type { PublicPortfolioSectionKey } from "@aurevia/shared";
import type { ReactNode } from "react";

/** Section title with the id the renderer's `aria-labelledby` and the sticky nav expect. */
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
      <h2
        id={`${sectionId(sectionKey)}-title`}
        className="font-display text-[22px] leading-8 font-bold text-foreground sm:text-[24px]"
      >
        {children}
      </h2>
      {aside ? <div className="text-[13px] text-muted-foreground">{aside}</div> : null}
    </div>
  );
}
