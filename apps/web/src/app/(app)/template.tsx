'use client';

import { m } from 'motion/react';
import { type ReactNode, useEffect, useState } from 'react';
import { DURATION } from '@/lib/motion';

const ENTER = { opacity: 0, y: 8 };

/** True until the first page of this visit has mounted (always true on the server). */
let firstPage = true;

/**
 * Page transition: a template remounts on every navigation, so each page fades
 * and rises in. The page that arrives with the server HTML shows at once instead:
 * starting it hidden would keep the content invisible until the JavaScript has
 * loaded and hydrated. Transforms never move layout (no CLS), and `MotionConfig
 * reducedMotion="user"` drops the rise under prefers-reduced-motion, leaving a
 * plain fade.
 */
export default function AppTemplate({ children }: { children: ReactNode }) {
  const [initial] = useState(() => (firstPage ? false : ENTER));
  useEffect(() => {
    firstPage = false;
  }, []);

  return (
    <m.div
      className="flex flex-1 flex-col"
      initial={initial}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: DURATION.panel }}
    >
      {children}
    </m.div>
  );
}
