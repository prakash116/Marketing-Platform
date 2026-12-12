"use client";

import {
  formatINR,
  formatINRCompact,
  SPEND_GROUP_BYS,
  type SpendGroupBy,
  type SpendReportRow,
} from "@aurevia/shared";
import { format } from "date-fns";
import { Download } from "lucide-react";
import { useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { FieldError, FieldLabel, Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { downloadSpendCsv, type SpendFilters, useSpendReport } from "@/lib/api/payments";

import { billingCopy as copy } from "./copy";

/** Bars shown for creator / job grouping; the table below always lists every row. */
const MAX_BARS = 10;

interface ChartRow {
  key: string;
  /** Axis tick (short). */
  tick: string;
  /** Tooltip and table (full). */
  label: string;
  spendPaise: number;
  payments: number;
}

function toChartRows(rows: SpendReportRow[], groupBy: SpendGroupBy): ChartRow[] {
  if (groupBy === "month") {
    return rows.map((r) => {
      const date = new Date(`${r.key}-01T00:00:00`);
      return {
        key: r.key,
        tick: format(date, "MMM yy"),
        label: format(date, "MMMM yyyy"),
        spendPaise: r.spendPaise,
        payments: r.payments,
      };
    });
  }
  return [...rows]
    .sort((a, b) => b.spendPaise - a.spendPaise)
    .map((r) => ({
      key: r.key,
      tick: r.label.length > 18 ? `${r.label.slice(0, 17)}…` : r.label,
      label: r.label,
      spendPaise: r.spendPaise,
      payments: r.payments,
    }));
}

function SpendTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: readonly { payload?: unknown }[];
}) {
  const row = payload?.[0]?.payload as ChartRow | undefined;
  if (!active || !row) return null;
  return (
    <div className="rounded-lg border border-border bg-card px-3 py-2 text-[12px] shadow-lg">
      <p className="text-muted-foreground">{row.label}</p>
      <p className="font-semibold text-foreground tabular-nums">{formatINR(row.spendPaise)}</p>
      <p className="text-muted-foreground tabular-nums">
        {row.payments} {copy.colPayments.toLowerCase()}
      </p>
    </div>
  );
}

const axisTick = { fill: "var(--muted-foreground)", fontSize: 12 };

/** One series (spend) on `--chart-1`: columns over time for months, ranked bars otherwise. */
function SpendChart({ rows, groupBy }: { rows: ChartRow[]; groupBy: SpendGroupBy }) {
  if (groupBy === "month") {
    return (
      <div className="h-64 w-full" aria-hidden="true">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={rows}
            margin={{ top: 8, right: 4, bottom: 0, left: 0 }}
            barCategoryGap="28%"
          >
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis dataKey="tick" tickLine={false} axisLine={false} tick={axisTick} />
            <YAxis
              width={60}
              tickLine={false}
              axisLine={false}
              tick={axisTick}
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
              maxBarSize={36}
              isAnimationActive={false}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    );
  }
  const shown = rows.slice(0, MAX_BARS);
  return (
    <div className="w-full" style={{ height: shown.length * 40 + 24 }} aria-hidden="true">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={shown}
          layout="vertical"
          margin={{ top: 0, right: 12, bottom: 0, left: 0 }}
          barCategoryGap="30%"
        >
          <CartesianGrid horizontal={false} stroke="var(--border)" />
          <XAxis
            type="number"
            tickLine={false}
            axisLine={false}
            tick={axisTick}
            tickFormatter={(v: number) => formatINRCompact(v)}
          />
          <YAxis
            type="category"
            dataKey="tick"
            width={140}
            tickLine={false}
            axisLine={false}
            tick={axisTick}
          />
          <Tooltip
            cursor={{ fill: "var(--muted)", opacity: 0.6, stroke: "none" }}
            content={<SpendTooltip />}
          />
          <Bar
            dataKey="spendPaise"
            fill="var(--chart-1)"
            radius={[0, 4, 4, 0]}
            maxBarSize={24}
            isAnimationActive={false}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4">
      <p className="text-[12px] text-muted-foreground">{label}</p>
      <p className="mt-1 truncate font-display text-[22px] font-bold text-foreground tabular-nums">
        {value}
      </p>
      {sub ? <p className="truncate text-[12px] text-text-secondary">{sub}</p> : null}
    </div>
  );
}

/** Spend report: date range + grouping, totals, a chart, the full table and a CSV export. */
export function SpendReportView() {
  const [filters, setFilters] = useState<SpendFilters>({ groupBy: "month" });
  const [exporting, setExporting] = useState(false);
  const rangeInvalid = Boolean(filters.from && filters.to && filters.from > filters.to);
  const report = useSpendReport(filters);
  const group = copy.groupByLabel[filters.groupBy];
  const rows = report.data ? toChartRows(report.data.rows, filters.groupBy) : [];
  const paymentsCount = rows.reduce((n, r) => n + r.payments, 0);
  const top =
    filters.groupBy === "month"
      ? [...rows].sort((a, b) => b.spendPaise - a.spendPaise)[0]
      : rows[0];

  const exportCsv = async () => {
    setExporting(true);
    try {
      await downloadSpendCsv(filters);
    } catch {
      toast.error(copy.exportFailed);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 sm:flex-row sm:flex-wrap sm:items-end">
        <div className="flex flex-col gap-1.5">
          <FieldLabel htmlFor="spend-from">{copy.from}</FieldLabel>
          <Input
            id="spend-from"
            type="date"
            className="h-10 sm:w-44"
            value={filters.from ?? ""}
            max={filters.to}
            onChange={(e) => setFilters((f) => ({ ...f, from: e.target.value || undefined }))}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <FieldLabel htmlFor="spend-to">{copy.to}</FieldLabel>
          <Input
            id="spend-to"
            type="date"
            className="h-10 sm:w-44"
            value={filters.to ?? ""}
            min={filters.from}
            aria-invalid={rangeInvalid || undefined}
            aria-describedby={rangeInvalid ? "spend-range-error" : undefined}
            onChange={(e) => setFilters((f) => ({ ...f, to: e.target.value || undefined }))}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <FieldLabel htmlFor="spend-group">{copy.groupBy}</FieldLabel>
          <Select
            value={filters.groupBy}
            onValueChange={(v) => setFilters((f) => ({ ...f, groupBy: v as SpendGroupBy }))}
          >
            <SelectTrigger id="spend-group" className="h-10 sm:w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SPEND_GROUP_BYS.map((g) => (
                <SelectItem key={g} value={g}>
                  {copy.groupByLabel[g]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {filters.from || filters.to ? (
          <Button
            variant="ghost"
            onClick={() => setFilters((f) => ({ groupBy: f.groupBy }))}
            className="sm:self-end"
          >
            {copy.clearDates}
          </Button>
        ) : null}
        <Button
          variant="secondary"
          className="sm:ml-auto sm:self-end"
          loading={exporting}
          disabled={rangeInvalid}
          onClick={() => void exportCsv()}
        >
          <Download aria-hidden="true" />
          {copy.exportCsv}
        </Button>
        {rangeInvalid ? (
          <FieldError id="spend-range-error" className="sm:basis-full">
            {copy.rangeError}
          </FieldError>
        ) : null}
      </div>

      {report.isLoading ? (
        <div className="flex flex-col gap-3">
          <div className="grid gap-3 sm:grid-cols-3">
            {Array.from({ length: 3 }, (_, i) => (
              <Skeleton key={i} className="h-24 rounded-2xl" />
            ))}
          </div>
          <Skeleton className="h-72 rounded-2xl" />
        </div>
      ) : report.isError ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-card px-6 py-12 text-center">
          <p className="text-[14px] text-text-secondary">{copy.error}</p>
          <Button variant="secondary" onClick={() => void report.refetch()}>
            {copy.retry}
          </Button>
        </div>
      ) : report.data ? (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <Stat label={copy.totalSpend} value={formatINR(report.data.totalPaise)} />
            <Stat label={copy.paymentsCount} value={String(paymentsCount)} />
            <Stat
              label={copy.biggest(group)}
              value={top ? formatINR(top.spendPaise) : ""}
              sub={top?.label}
            />
          </div>

          {rows.length ? (
            <section
              aria-labelledby="spend-chart-title"
              className="rounded-2xl border border-border bg-card p-4 sm:p-5"
            >
              <h2 id="spend-chart-title" className="mb-4 text-[15px] font-semibold text-foreground">
                {copy.chartTitle(group)}
              </h2>
              <SpendChart rows={rows} groupBy={filters.groupBy} />
              <div className="mt-5 overflow-x-auto">
                <table className="w-full text-[13px]">
                  <caption className="sr-only">{copy.tableCaption(group)}</caption>
                  <thead>
                    <tr className="border-b border-border text-left text-[12px] text-muted-foreground">
                      <th scope="col" className="py-2 pr-3 font-medium">
                        {group}
                      </th>
                      <th scope="col" className="py-2 pr-3 text-right font-medium">
                        {copy.colPayments}
                      </th>
                      <th scope="col" className="py-2 text-right font-medium">
                        {copy.colSpend}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => (
                      <tr key={r.key} className="border-b border-border last:border-0">
                        <th scope="row" className="py-2 pr-3 text-left font-normal text-foreground">
                          {r.label}
                        </th>
                        <td className="py-2 pr-3 text-right text-text-secondary tabular-nums">
                          {r.payments}
                        </td>
                        <td className="py-2 text-right font-medium text-foreground tabular-nums">
                          {formatINR(r.spendPaise)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t border-border-strong">
                      <th scope="row" className="py-2 pr-3 text-left font-semibold">
                        {copy.total}
                      </th>
                      <td className="py-2 pr-3 text-right font-semibold tabular-nums">
                        {paymentsCount}
                      </td>
                      <td className="py-2 text-right font-semibold tabular-nums">
                        {formatINR(report.data.totalPaise)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
              <p className="mt-3 text-[12px] text-muted-foreground">{copy.spendNote}</p>
            </section>
          ) : (
            <div className="rounded-2xl border border-dashed border-border bg-card px-6 py-12 text-center text-[14px] text-text-secondary">
              {copy.emptySpend}
            </div>
          )}
        </>
      ) : null}
    </div>
  );
}
