/** Motion tokens (ARCHITECTURE §7), mirrored from `--motion-ease` for `motion`. */
export const EASE_STANDARD: [number, number, number, number] = [0.2, 0.8, 0.2, 1];

/** 150 ms for hover-sized changes, 250 ms for panels and pages. */
export const DURATION = { hover: 0.15, panel: 0.25 } as const;

interface StaggerOptions {
  stepMs: number;
  maxSteps: number;
}

/** Gap between staggered entrances, and the step after which later items stop waiting. */
export const STAGGER: Readonly<StaggerOptions> = { stepMs: 35, maxSteps: 10 };

/**
 * Delay of the item at `index` in a staggered entrance, in ms. Capped so long lists
 * (and rows loaded with "Show more") never wait more than `maxSteps` steps.
 */
export function staggerDelay(
  index: number,
  { stepMs, maxSteps }: StaggerOptions = STAGGER,
): number {
  return Math.min(Math.max(0, Math.floor(index)), maxSteps) * stepMs;
}
