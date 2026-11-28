/** A UTC calendar month, formatted as `YYYY-MM`. */
export type MonthKey = string;

export interface MonthWindow {
  /** Oldest first, ending with the current month. */
  keys: MonthKey[];
  /** Start of the oldest month, inclusive (UTC). */
  start: Date;
}

const keyOf = (year: number, monthIndex: number): MonthKey =>
  `${year}-${String(monthIndex + 1).padStart(2, '0')}`;

/** The last `months` UTC months ending with the month of `now`. */
export function monthWindow(months: number, now: Date): MonthWindow {
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth();
  const keys: MonthKey[] = [];
  for (let offset = months - 1; offset >= 0; offset -= 1) {
    // Date.UTC normalizes negative months into earlier years.
    const date = new Date(Date.UTC(year, month - offset, 1));
    keys.push(keyOf(date.getUTCFullYear(), date.getUTCMonth()));
  }
  return { keys, start: new Date(Date.UTC(year, month - (months - 1), 1)) };
}

export interface MonthCount {
  month: MonthKey;
  count: number;
}

/** Spreads sparse per-month counts over `keys`, with zeros where a month has no rows. */
export function fillMonths(keys: MonthKey[], rows: MonthCount[]): number[] {
  const counts = new Map(rows.map((row) => [row.month, row.count]));
  return keys.map((key) => counts.get(key) ?? 0);
}
