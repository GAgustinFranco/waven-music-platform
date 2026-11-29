'use client';

import NumberFlow, { type Format } from '@number-flow/react';
import { useReducedMotion } from 'motion/react';
import { cn } from 'cn';
import { useEffect, useState } from 'react';
import { numberFormat } from '@/lib/format';
import { useLocale } from '@/lib/i18n/i18n-provider';

interface AnimatedNumberProps {
  value: number;
  format?: Format;
  className?: string;
}

/**
 * A number whose digits roll up from 0 on mount and roll again whenever it changes.
 *
 * - Screen readers get the plain formatted number (the animated glyphs are `aria-hidden`).
 * - An invisible copy of the final text holds the width, so nothing around it shifts
 *   while the digits roll.
 * - With reduced motion it starts at the real value, and NumberFlow skips the animation
 *   (`respectMotionPreference`).
 */
export function AnimatedNumber({ value, format, className }: AnimatedNumberProps) {
  const locale = useLocale();
  const reduced = useReducedMotion() ?? false;
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // A frame later, so the 0 → value change runs as an animation.
    const frame = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  const text = numberFormat(locale, format).format(value);
  const shown = mounted || reduced ? value : 0;

  return (
    <span className={cn('inline-grid tabular-nums', className)}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" className="invisible col-start-1 row-start-1">
        {text}
      </span>
      <NumberFlow
        aria-hidden="true"
        className="col-start-1 row-start-1"
        value={shown}
        locales={locale}
        format={format}
        respectMotionPreference
      />
    </span>
  );
}
