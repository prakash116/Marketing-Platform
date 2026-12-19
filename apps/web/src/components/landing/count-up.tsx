"use client";

import { formatINRCompact } from "@aurevia/shared";
import { useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";

import { countUpValue } from "@/lib/count-up";

const DURATION_MS = 1200;
const en = new Intl.NumberFormat("en-IN");

/** Server components cannot pass functions, so the formatter is picked by name. */
export type CountUpFormat = "count" | "inr";
const formatters: Record<CountUpFormat, (n: number) => string> = {
  count: (n) => en.format(n),
  // Whole rupees: paise are noise at this size.
  inr: (n) => formatINRCompact(Math.round(n / 100) * 100),
};

/**
 * Counts from 0 to `value` the first time it scrolls into view (rAF, 1.2 s, expo ease).
 * Reduced motion, or no JavaScript yet, shows the final number. `format` turns the number
 * into text (`count` = en-IN digits, `inr` = ₹ from paise), and the width is reserved so the
 * digits never reflow.
 */
export function CountUp({
  value,
  format: formatName,
  className,
}: {
  value: number;
  format: CountUpFormat;
  className?: string;
}) {
  const format = formatters[formatName];
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.6 });
  const reduced = useReducedMotion();
  const [shown, setShown] = useState(value);
  const [armed, setArmed] = useState(false);

  // Start from 0 only once the element is visible, so the server HTML carries the real number.
  if (inView && !armed && !reduced) {
    setArmed(true);
    setShown(0);
  }

  useEffect(() => {
    if (!armed) return;
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const next = countUpValue(value, now - start, DURATION_MS);
      setShown(next);
      if (next < value) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [armed, value]);

  return (
    <span ref={ref} className={className} style={{ minWidth: `${format(value).length}ch` }}>
      {format(shown)}
    </span>
  );
}
