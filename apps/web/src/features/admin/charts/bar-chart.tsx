'use client';

import { useReducedMotion } from 'motion/react';
import {
  Bar,
  BarChart as RechartsBarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  type TooltipContentProps,
  XAxis,
  YAxis,
} from 'recharts';

/**
 * Chart colors are CSS variables, resolved by the browser inside the SVG, so they
 * follow the theme (including the dynamic cover palette) without re-rendering.
 */
export const CHART_COLORS = {
  brand: 'var(--color-brand)',
  brandHover: 'var(--color-brand-hover)',
  neutral: 'var(--color-muted-foreground)',
  neutralHover: 'var(--color-foreground)',
  grid: 'var(--color-border)',
  axis: 'var(--color-muted-foreground)',
  cursor: 'var(--color-muted)',
} as const;

export interface ChartSeries<K extends string> {
  key: K;
  label: string;
  color: string;
  hoverColor: string;
}

type Row = Record<string, string | number>;

interface BarChartProps<K extends string> {
  data: readonly Row[];
  /** Field holding the category (a day or a month). */
  xKey: string;
  series: readonly ChartSeries<K>[];
  /** Accessible name of the SVG. */
  title: string;
  formatTick: (value: string) => string;
  formatLabel: (value: string) => string;
  formatValue: (value: number, series: ChartSeries<K>) => string;
}

/** A themed column chart: one shared y-axis, rounded tops, a hover/keyboard tooltip. */
export function BarChart<K extends string>({
  data,
  xKey,
  series,
  title,
  formatTick,
  formatLabel,
  formatValue,
}: BarChartProps<K>) {
  const reduceMotion = useReducedMotion() ?? false;
  return (
    <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 1, height: 1 }}>
      <RechartsBarChart
        data={[...data]}
        title={title}
        margin={{ top: 8, right: 4, bottom: 0, left: 0 }}
        barCategoryGap="20%"
        barGap={2}
      >
        <CartesianGrid vertical={false} stroke={CHART_COLORS.grid} strokeDasharray="3 3" />
        <XAxis
          dataKey={xKey}
          tickFormatter={formatTick}
          tick={{ fill: CHART_COLORS.axis, fontSize: 12 }}
          tickLine={false}
          axisLine={{ stroke: CHART_COLORS.grid }}
          minTickGap={16}
          interval="preserveStartEnd"
        />
        <YAxis
          allowDecimals={false}
          tick={{ fill: CHART_COLORS.axis, fontSize: 12 }}
          tickLine={false}
          axisLine={false}
          width={36}
        />
        <Tooltip
          cursor={{ fill: CHART_COLORS.cursor, stroke: 'none' }}
          isAnimationActive={!reduceMotion}
          content={(props: TooltipContentProps) => (
            <ChartTooltip
              {...props}
              series={series}
              formatLabel={formatLabel}
              formatValue={formatValue}
            />
          )}
        />
        {series.map((item) => (
          <Bar
            key={item.key}
            dataKey={item.key}
            name={item.label}
            fill={item.color}
            activeBar={{ fill: item.hoverColor }}
            radius={[4, 4, 0, 0]}
            maxBarSize={40}
            isAnimationActive={!reduceMotion}
            animationDuration={400}
          />
        ))}
      </RechartsBarChart>
    </ResponsiveContainer>
  );
}

function ChartTooltip<K extends string>({
  active,
  payload,
  label,
  series,
  formatLabel,
  formatValue,
}: TooltipContentProps & {
  series: readonly ChartSeries<K>[];
  formatLabel: (value: string) => string;
  formatValue: (value: number, series: ChartSeries<K>) => string;
}) {
  if (!active || payload.length === 0) {
    return null;
  }
  return (
    <div className="bg-elevated text-foreground rounded-md px-3 py-2 text-xs shadow-md">
      <p className="font-medium">{formatLabel(String(label))}</p>
      <ul className="mt-1 flex flex-col gap-0.5">
        {series.map((item) => {
          const entry = payload.find((row) => row.dataKey === item.key);
          return (
            <li key={item.key} className="text-muted-foreground flex items-center gap-2">
              {series.length > 1 && <Swatch color={item.color} />}
              <span className="tabular-nums">{formatValue(Number(entry?.value ?? 0), item)}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function Swatch({ color }: { color: string }) {
  return (
    <span
      aria-hidden="true"
      className="size-2.5 shrink-0 rounded-sm"
      style={{ background: color }}
    />
  );
}

/** HTML legend above a multi-series chart, so identity never relies on color alone. */
export function ChartLegend<K extends string>({ series }: { series: readonly ChartSeries<K>[] }) {
  return (
    <ul className="text-muted-foreground flex flex-wrap gap-4 text-sm">
      {series.map((item) => (
        <li key={item.key} className="flex items-center gap-2">
          <Swatch color={item.color} />
          {item.label}
        </li>
      ))}
    </ul>
  );
}
