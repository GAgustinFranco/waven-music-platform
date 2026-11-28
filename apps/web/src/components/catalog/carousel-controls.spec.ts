import { describe, expect, it, vi } from 'vitest';
import {
  type CarouselApi,
  carouselSnapshot,
  parseCarouselSnapshot,
  subscribeCarousel,
} from './carousel-controls';

function fakeApi(prev: boolean, next: boolean) {
  const listeners = new Map<string, Set<() => void>>();
  const api: CarouselApi & { emit(event: string): void; count(): number } = {
    canScrollPrev: () => prev,
    canScrollNext: () => next,
    on: vi.fn((event: string, callback: () => void) => {
      const set = listeners.get(event) ?? new Set();
      set.add(callback);
      listeners.set(event, set);
    }),
    off: vi.fn((event: string, callback: () => void) => {
      listeners.get(event)?.delete(callback);
    }),
    emit: (event) => listeners.get(event)?.forEach((callback) => callback()),
    count: () => [...listeners.values()].reduce((sum, set) => sum + set.size, 0),
  };
  return api;
}

describe('carousel controls', () => {
  it('disables both arrows until the carousel exists', () => {
    expect(parseCarouselSnapshot(carouselSnapshot(undefined))).toEqual({
      canPrev: false,
      canNext: false,
    });
  });

  it('reads both ends from the carousel', () => {
    expect(parseCarouselSnapshot(carouselSnapshot(fakeApi(false, true)))).toEqual({
      canPrev: false,
      canNext: true,
    });
    expect(parseCarouselSnapshot(carouselSnapshot(fakeApi(true, false)))).toEqual({
      canPrev: true,
      canNext: false,
    });
  });

  it('keeps the snapshot stable between events', () => {
    const api = fakeApi(true, true);
    expect(carouselSnapshot(api)).toBe(carouselSnapshot(api));
  });

  it('notifies on scroll and resize, and unsubscribes cleanly', () => {
    const api = fakeApi(false, true);
    const listener = vi.fn();
    const unsubscribe = subscribeCarousel(api)(listener);

    api.emit('select');
    api.emit('reInit');
    expect(listener).toHaveBeenCalledTimes(2);

    unsubscribe();
    expect(api.count()).toBe(0);
  });

  it('subscribes to nothing without a carousel', () => {
    expect(() => subscribeCarousel(undefined)(vi.fn())()).not.toThrow();
  });
});
