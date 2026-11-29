import { describe, expect, it } from 'vitest';
import { axisMonth, isEmptySeries, longMonth, shortDay, summarize } from './chart-data';

describe('date labels', () => {
  it('formats UTC days and months', () => {
    expect(shortDay('2026-11-03', 'en')).toBe('Nov 3');
    expect(longMonth('2026-11', 'en')).toBe('Nov 2026');
    expect(shortDay('2026-11-03', 'es')).toBe('3 nov');
  });

  it('adds the year to January on the axis', () => {
    expect(axisMonth('2026-12', 'en')).toBe('Dec');
    expect(axisMonth('2027-01', 'en')).toBe('Jan 27');
  });
});

describe('summarize', () => {
  it('adds the values and finds the first peak', () => {
    expect(summarize([1, 4, 0, 4])).toEqual({ total: 9, peakIndex: 1 });
  });

  it('has no peak when everything is zero', () => {
    expect(summarize([0, 0])).toEqual({ total: 0, peakIndex: null });
    expect(summarize([])).toEqual({ total: 0, peakIndex: null });
  });
});

describe('isEmptySeries', () => {
  it('is empty only when every series is all zeros', () => {
    expect(isEmptySeries([0, 0], [0])).toBe(true);
    expect(isEmptySeries([0, 0], [0, 1])).toBe(false);
    expect(isEmptySeries([])).toBe(true);
  });
});
