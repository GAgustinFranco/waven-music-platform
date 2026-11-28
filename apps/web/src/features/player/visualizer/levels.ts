/** FFT size of the analyser: 256 frequency bins, ~94 Hz each at 48 kHz. */
export const FFT_SIZE = 512;
export const BIN_COUNT = FFT_SIZE / 2;
/** Bars rest at this height when there is nothing to show (paused, reduced motion). */
export const REST_LEVEL = 0.12;
/**
 * Only the lower part of the spectrum is used: compressed music has little
 * energy above ~16 kHz, so those bars would always be flat.
 */
const USABLE_SPECTRUM = 0.66;
/** Extra gain for the highest band; treble carries less energy than bass. */
const TREBLE_TILT = 0.8;

/** A band of FFT bins, `[start, end)`. */
export interface Band {
  start: number;
  end: number;
}

/**
 * Splits `binCount` bins into `bars` log-spaced bands (closer to how we hear
 * pitch), skipping bin 0 (DC). Every band has at least one bin.
 */
export function bandEdges(bars: number, binCount = BIN_COUNT): Band[] {
  if (bars <= 0 || binCount < 2) {
    return [];
  }
  const last = Math.max(2, Math.floor(binCount * USABLE_SPECTRUM));
  const bands: Band[] = [];
  let start = 1;
  for (let index = 0; index < bars; index += 1) {
    const ideal = Math.round(Math.pow(last, (index + 1) / bars));
    // Never empty, and leave at least one bin per remaining band.
    const end = Math.min(Math.max(ideal, start + 1), last - (bars - index - 1));
    bands.push({ start, end: Math.max(end, start + 1) });
    start = Math.max(end, start + 1);
  }
  return bands;
}

/** Bar heights in 0…1 from byte frequency data (0…255 per bin). */
export function levelsFrom(data: ArrayLike<number>, bands: readonly Band[]): number[] {
  return bands.map(({ start, end }, index) => {
    let sum = 0;
    let count = 0;
    for (let bin = start; bin < end && bin < data.length; bin += 1) {
      sum += data[bin] ?? 0;
      count += 1;
    }
    if (count === 0) {
      return REST_LEVEL;
    }
    const tilt = bands.length > 1 ? 1 + (TREBLE_TILT * index) / (bands.length - 1) : 1;
    const level = (sum / count / 255) * tilt;
    return Math.min(1, Math.max(REST_LEVEL, level));
  });
}
