/** The part of Embla's API the prev/next arrows read; kept small so it is easy to fake. */
export interface CarouselApi {
  canScrollPrev(): boolean;
  canScrollNext(): boolean;
  on(event: CarouselEvent, callback: () => void): unknown;
  off(event: CarouselEvent, callback: () => void): unknown;
}

type CarouselEvent = 'init' | 'reInit' | 'select' | 'resize' | 'slidesChanged';

/** Every event that can change whether there is anything left to scroll to. */
const EVENTS: readonly CarouselEvent[] = ['init', 'reInit', 'select', 'resize', 'slidesChanged'];

export interface CarouselEnds {
  canPrev: boolean;
  canNext: boolean;
}

/** Both arrows off until Embla has measured the shelf. */
export const NO_SCROLL: CarouselEnds = { canPrev: false, canNext: false };

/** `useSyncExternalStore` subscriber for an Embla instance (a no-op until it exists). */
export function subscribeCarousel(api: CarouselApi | undefined) {
  return (listener: () => void): (() => void) => {
    if (!api) {
      return () => undefined;
    }
    for (const event of EVENTS) {
      api.on(event, listener);
    }
    return () => {
      for (const event of EVENTS) {
        api.off(event, listener);
      }
    };
  };
}

/**
 * Encodes the ends as a primitive, so `useSyncExternalStore` sees a stable snapshot
 * between events instead of a new object on every read.
 */
export function carouselSnapshot(api: CarouselApi | undefined): `${boolean}:${boolean}` {
  return api ? `${api.canScrollPrev()}:${api.canScrollNext()}` : 'false:false';
}

export function parseCarouselSnapshot(snapshot: string): CarouselEnds {
  const [prev, next] = snapshot.split(':');
  return { canPrev: prev === 'true', canNext: next === 'true' };
}
