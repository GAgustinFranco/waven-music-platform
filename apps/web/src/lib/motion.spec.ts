import { describe, expect, it } from 'vitest';
import { STAGGER, staggerDelay } from './motion';

describe('staggerDelay', () => {
  it('grows one step per item', () => {
    expect(staggerDelay(0)).toBe(0);
    expect(staggerDelay(1)).toBe(STAGGER.stepMs);
    expect(staggerDelay(4)).toBe(4 * STAGGER.stepMs);
  });

  it('caps the wait for long lists', () => {
    expect(staggerDelay(STAGGER.maxSteps + 25)).toBe(STAGGER.maxSteps * STAGGER.stepMs);
  });

  it('treats negative and fractional indexes safely', () => {
    expect(staggerDelay(-3)).toBe(0);
    expect(staggerDelay(2.7)).toBe(2 * STAGGER.stepMs);
  });

  it('accepts a custom step and cap', () => {
    expect(staggerDelay(5, { stepMs: 10, maxSteps: 3 })).toBe(30);
  });
});
