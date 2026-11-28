import { describe, expect, it } from 'vitest';
import { BIN_COUNT, REST_LEVEL, bandEdges, levelsFrom } from './levels';

describe('bandEdges', () => {
  it('returns contiguous, non-empty bands that skip the DC bin', () => {
    const bands = bandEdges(24);
    expect(bands).toHaveLength(24);
    expect(bands[0]?.start).toBe(1);
    bands.forEach((band, index) => {
      expect(band.end).toBeGreaterThan(band.start);
      if (index > 0) {
        expect(band.start).toBe(bands[index - 1]?.end);
      }
    });
    expect(bands.at(-1)?.end).toBeLessThanOrEqual(BIN_COUNT);
  });

  it('gives high bands more bins than low ones (log spacing)', () => {
    const bands = bandEdges(8);
    const width = (index: number) => (bands[index]?.end ?? 0) - (bands[index]?.start ?? 0);
    expect(width(7)).toBeGreaterThan(width(0));
  });

  it('still fits when there are more bars than usable bins', () => {
    const bands = bandEdges(10, 8);
    expect(bands.every((band) => band.end > band.start)).toBe(true);
  });

  it('returns nothing for no bars', () => {
    expect(bandEdges(0)).toEqual([]);
  });
});

describe('levelsFrom', () => {
  const bands = [
    { start: 1, end: 3 },
    { start: 3, end: 5 },
  ];

  it('rests on silence', () => {
    expect(levelsFrom(new Uint8Array(8), bands)).toEqual([REST_LEVEL, REST_LEVEL]);
  });

  it('averages each band into 0…1 and boosts treble', () => {
    const data = Uint8Array.from([255, 102, 102, 102, 102, 0, 0, 0]);
    const [bass, treble] = levelsFrom(data, bands);
    expect(bass).toBeCloseTo(0.4);
    expect(treble).toBeGreaterThan(bass ?? 0);
  });

  it('never goes above 1', () => {
    expect(levelsFrom(new Uint8Array(8).fill(255), bands)).toEqual([1, 1]);
  });
});
