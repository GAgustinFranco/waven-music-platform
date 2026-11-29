import { describe, expect, it } from 'vitest';
import type { HistoryEntry } from '@/lib/api/history';
import { en } from '@/lib/i18n/messages/en';
import { es } from '@/lib/i18n/messages/es';
import { dayLabel, groupByDay } from './group-by-day';

const now = new Date(2026, 10, 21, 15, 0);
const at = (id: string, date: Date) => ({ id, playedAt: date.toISOString() }) as HistoryEntry;

describe('dayLabel', () => {
  it('names today and yesterday', () => {
    expect(dayLabel(new Date(2026, 10, 21, 0, 5), now, en, 'en')).toBe('Today');
    expect(dayLabel(new Date(2026, 10, 20, 23, 59), now, en, 'en')).toBe('Yesterday');
  });

  it('shows the date, with the year only for other years', () => {
    expect(dayLabel(new Date(2026, 10, 2), now, en, 'en')).toBe('Monday, November 2');
    expect(dayLabel(new Date(2025, 11, 31), now, en, 'en')).toBe('Wednesday, December 31, 2025');
  });

  it('speaks Spanish', () => {
    expect(dayLabel(new Date(2026, 10, 20, 12), now, es, 'es')).toBe('Ayer');
    expect(dayLabel(new Date(2026, 10, 2), now, es, 'es')).toBe('lunes, 2 de noviembre');
  });
});

describe('groupByDay', () => {
  it('keeps the order and splits on local day changes', () => {
    const groups = groupByDay(
      [
        at('a', new Date(2026, 10, 21, 14)),
        at('b', new Date(2026, 10, 21, 9)),
        at('c', new Date(2026, 10, 20, 22)),
        at('d', new Date(2026, 10, 2, 8)),
      ],
      en,
      'en',
      now,
    );

    expect(groups.map((group) => [group.label, group.entries.map((entry) => entry.id)])).toEqual([
      ['Today', ['a', 'b']],
      ['Yesterday', ['c']],
      ['Monday, November 2', ['d']],
    ]);
    expect(groups.map((group) => group.start)).toEqual([0, 2, 3]);
  });

  it('returns no groups for no entries', () => {
    expect(groupByDay([], en, 'en', now)).toEqual([]);
  });
});
