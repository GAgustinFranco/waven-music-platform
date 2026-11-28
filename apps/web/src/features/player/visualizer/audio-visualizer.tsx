'use client';

import { cn } from 'cn';
import { useInView, useReducedMotion } from 'motion/react';
import { useEffect, useMemo, useRef } from 'react';
import { useAnimationFrame } from '@/features/auth/backdrop/shared';
import { usePlayerStore } from '@/stores/player.store';
import { audioAnalyser } from './audio-analyser';
import { REST_LEVEL, bandEdges, levelsFrom } from './levels';

interface AudioVisualizerProps {
  bars: number;
  /** Sizes the strip; the bars fill it, so the layout never shifts. */
  className?: string;
  barClassName?: string;
}

const scale = (level: number) => `scaleY(${level.toFixed(3)})`;

/**
 * Decorative spectrum bars driven by the real audio (Web Audio `AnalyserNode`).
 * Animates only while playing, on screen and without reduced motion; otherwise
 * the bars rest at a low, still height. Heights are written straight to the
 * DOM on each frame, without re-rendering.
 */
export function AudioVisualizer({ bars, className, barClassName }: AudioVisualizerProps) {
  const container = useRef<HTMLDivElement>(null);
  const barRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const playing = usePlayerStore((state) => state.isPlaying);
  const reduceMotion = useReducedMotion() ?? false;
  const visible = useInView(container);
  const bands = useMemo(() => bandEdges(bars), [bars]);
  const active = playing && visible && !reduceMotion;

  useAnimationFrame(() => {
    const data = audioAnalyser.read();
    if (!data) {
      return;
    }
    levelsFrom(data, bands).forEach((level, index) => {
      barRefs.current[index]?.style.setProperty('transform', scale(level));
    });
  }, active);

  useEffect(() => {
    if (active) {
      return;
    }
    for (const bar of barRefs.current) {
      bar?.style.setProperty('transform', scale(REST_LEVEL));
    }
  }, [active]);

  return (
    <div ref={container} aria-hidden="true" className={cn('flex items-end gap-0.5', className)}>
      {bands.map((_, index) => (
        <span
          key={index}
          ref={(element) => {
            barRefs.current[index] = element;
          }}
          className={cn(
            'bg-brand h-full flex-1 origin-bottom rounded-full motion-safe:transition-transform motion-safe:duration-75',
            barClassName,
          )}
          style={{ transform: scale(REST_LEVEL) }}
        />
      ))}
    </div>
  );
}
