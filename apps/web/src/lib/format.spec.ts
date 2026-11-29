import { describe, expect, it } from 'vitest';
import {
  describeDuration,
  formatDuration,
  formatMonthYear,
  formatNumber,
  formatTotalDuration,
  initialsOf,
  releaseYear,
} from './format';
import { en } from './i18n/messages/en';
import { es } from './i18n/messages/es';

describe('formatDuration', () => {
  it.each([
    [0, '0:00'],
    [5_000, '0:05'],
    [185_400, '3:05'],
    [599_600, '10:00'],
    [3_723_000, '1:02:03'],
    [-1_000, '0:00'],
  ])('%i ms → %s', (ms, expected) => {
    expect(formatDuration(ms)).toBe(expected);
  });
});

describe('formatTotalDuration', () => {
  it.each([
    [0, '0 min'],
    [2_520_000, '42 min'],
    [3_600_000, '1 hr'],
    [3_900_000, '1 hr 5 min'],
  ])('%i ms → %s', (ms, expected) => {
    expect(formatTotalDuration(ms, en)).toBe(expected);
  });

  it('uses Spanish units', () => {
    expect(formatTotalDuration(3_900_000, es)).toBe('1 h 5 min');
    expect(formatTotalDuration(3_600_000, es)).toBe('1 h');
  });
});

describe('describeDuration', () => {
  it('spells out minutes and seconds with plurals', () => {
    expect(describeDuration(185_000, en)).toBe('3 minutes 5 seconds');
    expect(describeDuration(61_000, en)).toBe('1 minute 1 second');
    expect(describeDuration(120_000, en)).toBe('2 minutes');
    expect(describeDuration(0, en)).toBe('0 seconds');
  });

  it('speaks Spanish', () => {
    expect(describeDuration(185_000, es)).toBe('3 minutos 5 segundos');
    expect(describeDuration(61_000, es)).toBe('1 minuto 1 segundo');
  });
});

describe('releaseYear', () => {
  it('extracts the year from an ISO date', () => {
    expect(releaseYear('2021-06-30')).toBe('2021');
  });

  it('returns null for missing or malformed dates', () => {
    expect(releaseYear(null)).toBeNull();
    expect(releaseYear('soon')).toBeNull();
  });
});

describe('dictionary counts', () => {
  it('picks the singular only for one', () => {
    expect(en.count.tracks(1)).toBe('1 track');
    expect(en.count.tracks(0)).toBe('0 tracks');
    expect(es.count.albums(12)).toBe('12 álbumes');
  });
});

describe('formatNumber', () => {
  it('groups digits the way each language does', () => {
    expect(formatNumber(12345, 'en')).toBe('12,345');
    expect(formatNumber(12345, 'es')).toBe('12.345');
  });
});

describe('initialsOf', () => {
  it.each([
    ['Ada Lovelace', 'AL'],
    ['  grace   brewster murray hopper ', 'GB'],
    ['Prince', 'P'],
    ['', ''],
  ])('%j → %j', (name, expected) => {
    expect(initialsOf(name)).toBe(expected);
  });
});

describe('formatMonthYear', () => {
  it('formats a timestamp as month and year', () => {
    expect(formatMonthYear('2026-11-15T12:00:00.000Z', 'en')).toBe('November 2026');
    expect(formatMonthYear('2026-11-15T12:00:00.000Z', 'es')).toBe('noviembre de 2026');
  });

  it('returns null for an invalid timestamp', () => {
    expect(formatMonthYear('not a date', 'en')).toBeNull();
  });
});
