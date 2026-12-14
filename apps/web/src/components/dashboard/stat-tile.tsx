import { ArrowRight, TrendingDown, TrendingUp, type LucideIcon } from "lucide-react";
import Link from "next/link";

import { cn } from "@/lib/utils";

import type { Route } from "next";

const TONES = {
  primary: "bg-primary-soft text-primary-soft-foreground",
  success: "bg-success-soft text-success-soft-foreground",
  accent: "bg-accent-soft text-accent-soft-foreground",
  warning: "bg-warning-soft text-warning-soft-foreground",
} as const;

export type StatTileTone = keyof typeof TONES;

/**
 * Clickable dashboard number (creator and business homes). Shows either a % change against
 * the previous period (`change`, with `changeLabel`) or a plain `detail` line.
 */
export function StatTile({
  href,
  icon: Icon,
  tone,
  label,
  value,
  detail,
  change,
  changeLabel,
  sparkline,
  className,
}: {
  href: Route;
  icon: LucideIcon;
  tone: StatTileTone;
  label: string;
  value: string;
  detail?: string;
  change?: number | null;
  changeLabel?: string;
  sparkline?: number[];
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "group flex min-w-0 flex-col gap-2 rounded-2xl border border-border bg-card p-4 transition duration-200 hover:-translate-y-0.5 hover:border-primary-border hover:shadow-lg hover:shadow-primary/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:hover:translate-y-0",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className={cn("flex size-9 items-center justify-center rounded-xl", TONES[tone])}>
          <Icon className="size-4.5" aria-hidden="true" />
        </span>
        <ArrowRight
          className="size-4 text-muted-foreground opacity-0 transition group-hover:opacity-100"
          aria-hidden="true"
        />
      </div>
      <p className="text-[12px] font-medium text-muted-foreground">{label}</p>
      <p className="truncate font-display text-[24px] leading-7 font-bold text-foreground tabular-nums">
        {value}
      </p>
      {sparkline ? <Sparkline values={sparkline} /> : null}
      {change !== undefined && change !== null ? (
        <p
          className={cn(
            "flex items-center gap-1 text-[12px] font-medium",
            change >= 0 ? "text-success" : "text-destructive",
          )}
        >
          {change >= 0 ? (
            <TrendingUp className="size-3.5" aria-hidden="true" />
          ) : (
            <TrendingDown className="size-3.5" aria-hidden="true" />
          )}
          {change >= 0 ? "+" : "−"}
          {Math.abs(change)}%
          <span className="truncate font-normal text-muted-foreground">{changeLabel}</span>
        </p>
      ) : detail ? (
        <p className="line-clamp-2 text-[12px] text-muted-foreground">{detail}</p>
      ) : null}
    </Link>
  );
}

function Sparkline({ values }: { values: number[] }) {
  const max = Math.max(1, ...values);
  const step = 100 / Math.max(1, values.length - 1);
  const points = values.map(
    (v, i) => `${(i * step).toFixed(2)},${(28 - (v / max) * 26).toFixed(2)}`,
  );
  return (
    <svg viewBox="0 0 100 30" preserveAspectRatio="none" className="h-7 w-full" aria-hidden="true">
      <polyline
        points={points.join(" ")}
        className="fill-none stroke-accent"
        strokeWidth="2"
        vectorEffect="non-scaling-stroke"
        strokeLinejoin="round"
      />
    </svg>
  );
}
