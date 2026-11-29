'use client';

import useEmblaCarousel from 'embla-carousel-react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useReducedMotion } from 'motion/react';
import { type ReactNode, useCallback, useId, useMemo, useSyncExternalStore } from 'react';
import { Button } from '@/components/ui/button';
import { carouselSnapshot, parseCarouselSnapshot, subscribeCarousel } from './carousel-controls';
import { MediaCardSkeleton } from './media-card';
import { useT } from '@/lib/i18n/i18n-provider';

/** Card widths: about two per row on phones, then fixed tiles (the same as `CARD_SIZES`). */
const SLIDE = 'min-w-0 shrink-0 grow-0 basis-[45%] sm:basis-44 lg:basis-50';

/**
 * A horizontal shelf of `MediaCard`s (`<li>` children): drag or swipe with inertia, snaps
 * to whole cards, and has prev/next arrows that show on hover or keyboard focus. Tabbing
 * to a card scrolls it into view instantly (Embla's slide focus), and under
 * prefers-reduced-motion the arrows jump instead of gliding.
 */
export function MediaCarousel({ label, children }: { label: string; children: ReactNode }) {
  const t = useT();
  const viewportId = useId();
  const reduceMotion = useReducedMotion() ?? false;
  const [viewportRef, api] = useEmblaCarousel({
    align: 'start',
    containScroll: 'trimSnaps',
    slidesToScroll: 'auto',
    skipSnaps: true,
  });

  const subscribe = useMemo(() => subscribeCarousel(api), [api]);
  const snapshot = useSyncExternalStore(
    subscribe,
    () => carouselSnapshot(api),
    () => carouselSnapshot(undefined),
  );
  const { canPrev, canNext } = parseCarouselSnapshot(snapshot);

  const scrollPrev = useCallback(() => api?.scrollPrev(reduceMotion), [api, reduceMotion]);
  const scrollNext = useCallback(() => api?.scrollNext(reduceMotion), [api, reduceMotion]);

  return (
    <div
      role="region"
      aria-roledescription={t.carousel.role}
      aria-label={label}
      className="group/carousel relative"
    >
      {/* No scrollbar: Embla moves the list with transforms. Card focus rings sit inside, so the edge does not clip them. */}
      <div ref={viewportRef} id={viewportId} className="overflow-hidden touch-pan-y">
        <ul className="flex gap-1 sm:gap-2 [&_a]:focus-visible:-outline-offset-2 [&>li]:min-w-0 [&>li]:shrink-0 [&>li]:grow-0 [&>li]:basis-[45%] sm:[&>li]:basis-44 lg:[&>li]:basis-50">
          {children}
        </ul>
      </div>
      <CarouselArrow
        direction="prev"
        label={t.carousel.back(label)}
        controls={viewportId}
        enabled={canPrev}
        onClick={scrollPrev}
      />
      <CarouselArrow
        direction="next"
        label={t.carousel.forward(label)}
        controls={viewportId}
        enabled={canNext}
        onClick={scrollNext}
      />
    </div>
  );
}

/**
 * Hidden until the shelf is hovered or holds focus, and on touch screens, where you
 * swipe. At an end it dims and goes inert but stays focusable (`aria-disabled`), so a
 * focused arrow never drops focus to the page when it reaches the last card.
 */
function CarouselArrow({
  direction,
  label,
  controls,
  enabled,
  onClick,
}: {
  direction: 'prev' | 'next';
  label: string;
  controls: string;
  enabled: boolean;
  onClick: () => void;
}) {
  const Icon = direction === 'prev' ? ChevronLeft : ChevronRight;
  return (
    <Button
      type="button"
      variant="secondary"
      size="icon-lg"
      aria-label={label}
      aria-controls={controls}
      aria-disabled={!enabled}
      onClick={enabled ? onClick : undefined}
      className={`absolute top-2/5 z-10 -translate-y-1/2 rounded-full shadow-md opacity-0 transition-opacity duration-150 ease-standard pointer-coarse:hidden group-hover/carousel:opacity-100 group-focus-within/carousel:opacity-100 aria-disabled:cursor-default aria-disabled:group-hover/carousel:opacity-40 aria-disabled:group-focus-within/carousel:opacity-40 ${
        direction === 'prev' ? 'left-1' : 'right-1'
      }`}
    >
      <Icon aria-hidden="true" />
    </Button>
  );
}

export function MediaCarouselSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div aria-hidden="true" className="flex gap-1 overflow-hidden sm:gap-2">
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className={SLIDE}>
          <MediaCardSkeleton />
        </div>
      ))}
    </div>
  );
}
