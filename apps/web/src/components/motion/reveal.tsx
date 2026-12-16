import type { ComponentPropsWithoutRef, CSSProperties } from "react";

export type RevealVariant = "up" | "scale";

export interface RevealProps extends ComponentPropsWithoutRef<"div"> {
  /** `up`: fade + 16 px rise (default). `scale`: the same plus a scale from 0.96. */
  variant?: RevealVariant;
  /** Seconds to wait once in view. */
  delay?: number;
  /**
   * Mark this element as a group: it does not animate itself, but its `Reveal` descendants
   * that enter the viewport together play one after another, `step` seconds apart.
   */
  group?: boolean;
  step?: number;
}

/**
 * Plays a fade-up (or scale-in) the first time the element scrolls into view, then stays.
 * A server component: it only renders `data-reveal` and a delay variable, and the CSS in
 * `globals.css` owns the transition. One `<RevealObserver>` on the page flips `data-in`
 * with a single IntersectionObserver, so wrapping forty cards costs no client JavaScript
 * and no duplicated payload. Reduced motion keeps the fade and drops the movement; with
 * scripting off the content is simply visible.
 */
export function Reveal({
  variant = "up",
  delay = 0,
  group = false,
  step = 0.07,
  style,
  children,
  ...props
}: RevealProps) {
  if (group) {
    return (
      <div data-reveal-group="" data-reveal-step={step} style={style} {...props}>
        {children}
      </div>
    );
  }
  const vars = { "--reveal-delay": `${delay}s` } as CSSProperties;
  return (
    <div data-reveal={variant} style={{ ...vars, ...style }} {...props}>
      {children}
    </div>
  );
}
