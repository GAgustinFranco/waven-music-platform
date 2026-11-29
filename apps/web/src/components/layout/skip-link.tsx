'use client';

import { useT } from '@/lib/i18n/i18n-provider';

/** The first focusable element of the app shell: jumps over the sidebar to `#main`. */
export function SkipLink() {
  const t = useT();
  return (
    <a
      href="#main"
      className="bg-brand text-primary-foreground sr-only z-50 rounded-md px-4 py-2 font-medium focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
    >
      {t.common.skipToContent}
    </a>
  );
}
