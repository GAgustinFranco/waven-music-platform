import type { ReactNode } from 'react';

/** A key cap, as in "Ctrl K". */
export function Kbd({ children }: { children: ReactNode }) {
  return (
    <kbd className="border-border bg-surface-2 rounded-sm border px-1.5 py-0.5 font-sans text-xs">
      {children}
    </kbd>
  );
}
