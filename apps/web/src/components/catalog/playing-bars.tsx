'use client';

import { useT } from '@/lib/i18n/i18n-provider';
import { cn } from 'cn';

/** Resting heights double as the still picture under reduced motion. */
const BARS = [
  { height: '55%', delay: '-0.3s' },
  { height: '100%', delay: '-0.7s' },
  { height: '75%', delay: '-0.1s' },
];

/**
 * A tiny equalizer for the playing track. It is decorative CSS, not the real audio
 * levels (those drive `AudioVisualizer`), and it stands still under reduced motion.
 */
export function PlayingBars({ className }: { className?: string }) {
  const t = useT();
  return (
    <span
      role="img"
      aria-label={t.player.playing}
      className={cn('inline-flex h-3.5 items-end gap-[2px]', className)}
    >
      {BARS.map((bar) => (
        <span
          key={bar.delay}
          className="bg-brand motion-safe:animate-equalizer w-[3px] origin-bottom rounded-full"
          style={{ height: bar.height, animationDelay: bar.delay }}
        />
      ))}
    </span>
  );
}
