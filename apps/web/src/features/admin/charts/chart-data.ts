/** `2026-11-03` → `Nov 3` (UTC, so the server's day never shifts). */
export const shortDay = (date: string) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString('en', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  });

/** `2026-11` → `Nov 2026`. */
export const longMonth = (month: string) =>
  new Date(`${month}-01T00:00:00Z`).toLocaleDateString('en', {
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });

/** `2026-11` → `Nov`, or `Jan 27` in January so the axis shows where a year starts. */
export const axisMonth = (month: string) => {
  const date = new Date(`${month}-01T00:00:00Z`);
  const name = date.toLocaleDateString('en', { month: 'short', timeZone: 'UTC' });
  return date.getUTCMonth() === 0 ? `${name} ${String(date.getUTCFullYear()).slice(2)}` : name;
};

export interface SeriesSummary {
  total: number;
  /** Index of the highest value (the first one on ties), or `null` when everything is zero. */
  peakIndex: number | null;
}

export function summarize(values: readonly number[]): SeriesSummary {
  let total = 0;
  let peakIndex: number | null = null;
  values.forEach((value, index) => {
    total += value;
    if (value > 0 && (peakIndex === null || value > (values[peakIndex] ?? 0))) {
      peakIndex = index;
    }
  });
  return { total, peakIndex };
}

/** Whether every value of every series is zero, so the chart shows its empty state. */
export const isEmptySeries = (...series: readonly (readonly number[])[]) =>
  series.every((values) => values.every((value) => value === 0));
