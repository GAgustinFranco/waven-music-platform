import { fillMonths, monthWindow } from './month-series.js';

describe('monthWindow', () => {
  it('ends with the current UTC month, oldest first', () => {
    const window = monthWindow(3, new Date('2026-11-28T12:00:00Z'));
    expect(window.keys).toEqual(['2026-09', '2026-10', '2026-11']);
    expect(window.start.toISOString()).toBe('2026-09-01T00:00:00.000Z');
  });

  it('crosses year boundaries', () => {
    const window = monthWindow(4, new Date('2026-02-10T00:00:00Z'));
    expect(window.keys).toEqual(['2025-11', '2025-12', '2026-01', '2026-02']);
    expect(window.start.toISOString()).toBe('2025-11-01T00:00:00.000Z');
  });

  it('uses UTC, not the local month', () => {
    // Still November in UTC even where it is already December locally.
    const window = monthWindow(1, new Date('2026-11-30T23:30:00Z'));
    expect(window.keys).toEqual(['2026-11']);
  });

  it('returns a single month', () => {
    expect(monthWindow(1, new Date('2026-01-01T00:00:00Z')).keys).toEqual(['2026-01']);
  });
});

describe('fillMonths', () => {
  const keys = ['2026-09', '2026-10', '2026-11'];

  it('fills months without rows with zeros', () => {
    expect(fillMonths(keys, [{ month: '2026-10', count: 4 }])).toEqual([0, 4, 0]);
  });

  it('ignores rows outside the window', () => {
    expect(
      fillMonths(keys, [
        { month: '2026-08', count: 7 },
        { month: '2026-11', count: 2 },
      ]),
    ).toEqual([0, 0, 2]);
  });

  it('returns all zeros for no rows', () => {
    expect(fillMonths(keys, [])).toEqual([0, 0, 0]);
  });
});
