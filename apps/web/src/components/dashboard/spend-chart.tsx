"use client";

import { formatINR, formatINRCompact, type SpendMonth } from "@aurevia/shared";
import { format } from "date-fns";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { dashboardChartCopy } from "./copy";

interface Row {
  label: string;
  fullLabel: string;
  spendPaise: number;
}

function toRows(months: SpendMonth[]): Row[] {
  return months.map((m) => {
    const date = new Date(`${m.month}-01T00:00:00`);
    return {
      label: format(date, "MMM"),
      fullLabel: format(date, "MMMM yyyy"),
      spendPaise: m.spendPaise,
    };
  });
}

/** Recharts injects `active` and `payload` into the element passed as `content`. */
function SpendTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: readonly { payload?: unknown }[];
}) {
  const row = payload?.[0]?.payload as Row | undefined;
  if (!active || !row) return null;
  return (
    <div className="rounded-lg border border-border bg-card px-3 py-2 text-[12px] shadow-lg">
      <p className="text-muted-foreground">{row.fullLabel}</p>
      <p className="font-semibold text-foreground tabular-nums">{formatINR(row.spendPaise)}</p>
    </div>
  );
}

/**
 * Monthly spend (one series): single-hue bars on `--chart-1`, which has its own validated
 * dark-mode step. Hover shows the month's total; the same numbers are in a visually hidden
 * table for screen readers.
 */
export function SpendChart({ months }: { months: SpendMonth[] }) {
  const rows = toRows(months);
  return (
    <figure className="m-0">
      <div className="h-56 w-full" aria-hidden="true">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={rows}
            margin={{ top: 8, right: 4, bottom: 0, left: 0 }}
            barCategoryGap="28%"
          >
            <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="0" />
            <XAxis
              dataKey="label"
              tickLine={false}
              axisLine={false}
              tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
              interval="preserveStartEnd"
            />
            <YAxis
              width={56}
              tickLine={false}
              axisLine={false}
              allowDecimals={false}
              tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
              tickFormatter={(v: number) => formatINRCompact(v)}
            />
            <Tooltip
              cursor={{ fill: "var(--muted)", opacity: 0.6, stroke: "none" }}
              content={<SpendTooltip />}
            />
            <Bar
              dataKey="spendPaise"
              fill="var(--chart-1)"
              radius={[4, 4, 0, 0]}
              maxBarSize={28}
              isAnimationActive={false}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <table className="sr-only">
        <caption>{dashboardChartCopy.tableCaption}</caption>
        <thead>
          <tr>
            <th scope="col">{dashboardChartCopy.month}</th>
            <th scope="col">{dashboardChartCopy.spend}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.fullLabel}>
              <th scope="row">{row.fullLabel}</th>
              <td>{formatINR(row.spendPaise)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
