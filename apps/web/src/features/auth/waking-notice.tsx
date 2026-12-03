'use client';

import { Loader2 } from 'lucide-react';
import { useT } from '@/lib/i18n/i18n-provider';
import { useAuthStore } from '@/stores/auth.store';

/**
 * Explains a long wait: the free API host sleeps when idle and needs about a
 * minute to wake up. The live region stays mounted so the message is announced.
 */
export function WakingNotice() {
  const t = useT();
  const apiSlow = useAuthStore((state) => state.apiSlow);

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 top-4 z-50 flex justify-center px-4"
    >
      {apiSlow ? (
        <p className="bg-elevated text-foreground border-border flex max-w-md items-start gap-3 rounded-md border px-4 py-3 text-sm shadow-lg">
          <Loader2
            aria-hidden="true"
            className="text-brand mt-0.5 size-4 shrink-0 animate-spin motion-reduce:animate-none"
          />
          <span>
            <span className="font-semibold">{t.auth.wakingTitle}</span>{' '}
            <span className="text-muted-foreground">{t.auth.wakingDescription}</span>
          </span>
        </p>
      ) : null}
    </div>
  );
}
