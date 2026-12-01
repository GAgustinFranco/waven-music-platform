'use client';

import { useInView } from 'motion/react';
import { useRef } from 'react';

/** Bar heights (%) and loop lengths (s) for the equalizer; fixed, so the server and client agree. */
const BARS = [
  [38, 3.1],
  [62, 2.6],
  [48, 3.7],
  [80, 2.9],
  [56, 3.4],
  [92, 2.4],
  [70, 3.9],
  [44, 2.8],
  [86, 3.3],
  [64, 2.5],
  [100, 3.6],
  [74, 2.7],
  [52, 3.2],
  [88, 2.9],
  [60, 3.8],
  [78, 2.6],
  [42, 3.5],
  [68, 3],
  [94, 2.8],
  [50, 3.4],
  [72, 2.5],
  [36, 3.7],
  [58, 3.1],
  [30, 2.7],
] as const;

/**
 * Decorative background for the Premium page: soft lights in the theme's colors,
 * a faint grid and a slow equalizer in the space the plan cards leave free. The
 * page is the query container, so the grid and the equalizer only appear when
 * there is room beside the cards. Animations pause off screen and stop under
 * prefers-reduced-motion.
 */
export function PremiumBackdrop() {
  const root = useRef<HTMLDivElement>(null);
  const visible = useInView(root);

  return (
    <div
      ref={root}
      aria-hidden="true"
      data-paused={visible ? undefined : ''}
      className="premium-backdrop"
    >
      <div className="premium-glow premium-glow-1" />
      <div className="premium-glow premium-glow-2" />
      <div className="premium-grid" />
      <div className="premium-eq">
        {BARS.map(([height, seconds], index) => (
          <span
            key={index}
            className="premium-eq-bar"
            style={{
              height: `${height}%`,
              animationDuration: `${seconds}s`,
              animationDelay: `${-index * 0.37}s`,
            }}
          />
        ))}
      </div>
    </div>
  );
}
