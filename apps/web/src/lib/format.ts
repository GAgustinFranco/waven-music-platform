import type { Dictionary } from './i18n/dictionaries';
import type { Locale } from './i18n/locale';

/** Track length as `m:ss` (or `h:mm:ss` past an hour), for Geist Mono columns. */
export function formatDuration(ms: number): string {
  const totalSeconds = Math.max(0, Math.round(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = String(totalSeconds % 60).padStart(2, '0');
  return hours > 0
    ? `${hours}:${String(minutes).padStart(2, '0')}:${seconds}`
    : `${minutes}:${seconds}`;
}

/** Album length in words, e.g. `42 min` or `1 hr 5 min` (`1 h 5 min` in Spanish). */
export function formatTotalDuration(ms: number, t: Dictionary): string {
  const totalMinutes = Math.max(0, Math.round(ms / 60_000));
  return t.format.totalDuration(Math.floor(totalMinutes / 60), totalMinutes % 60);
}

/** Spoken form of a duration for screen readers, e.g. `3 minutes 5 seconds`. */
export function describeDuration(ms: number, t: Dictionary): string {
  const totalSeconds = Math.max(0, Math.round(ms / 1000));
  return t.format.spokenDuration(Math.floor(totalSeconds / 60), totalSeconds % 60);
}

/** Year from an ISO `YYYY-MM-DD` date, or null. */
export function releaseYear(date: string | null): string | null {
  const year = date?.slice(0, 4);
  return year && /^\d{4}$/.test(year) ? year : null;
}

/** Up to two initials for an avatar fallback ("Ada Lovelace" → "AL"). */
export const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');

const formatters = new Map<string, Intl.DateTimeFormat | Intl.NumberFormat>();

/** Intl formatters are costly to build, so each locale/options pair is built once. */
function cached<T extends Intl.DateTimeFormat | Intl.NumberFormat>(key: string, build: () => T): T {
  let formatter = formatters.get(key);
  if (!formatter) {
    formatter = build();
    formatters.set(key, formatter);
  }
  return formatter as T;
}

export const dateFormat = (locale: Locale, options: Intl.DateTimeFormatOptions) =>
  cached(`d|${locale}|${JSON.stringify(options)}`, () => new Intl.DateTimeFormat(locale, options));

export const numberFormat = (locale: Locale, options: Intl.NumberFormatOptions = {}) =>
  cached(`n|${locale}|${JSON.stringify(options)}`, () => new Intl.NumberFormat(locale, options));

/** `1,234` in English, `1234` or `12.345` in Spanish. */
export const formatNumber = (value: number, locale: Locale) => numberFormat(locale).format(value);

/** "November 2026" ("noviembre de 2026") from an ISO timestamp, or null if it does not parse. */
export function formatMonthYear(iso: string, locale: Locale): string | null {
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? null
    : dateFormat(locale, { month: 'long', year: 'numeric' }).format(date);
}
