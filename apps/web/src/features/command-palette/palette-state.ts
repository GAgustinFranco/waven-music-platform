'use client';

import { useSyncExternalStore } from 'react';

/** Whether the command palette is open: UI state shared by the palette and its triggers. */
let open = false;
const listeners = new Set<() => void>();

export function setPaletteOpen(next: boolean): void {
  if (next !== open) {
    open = next;
    listeners.forEach((listener) => listener());
  }
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const usePaletteOpen = () =>
  useSyncExternalStore(
    subscribe,
    () => open,
    () => false,
  );

const isApple = () => /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

/** "⌘" on Apple devices, "Ctrl" elsewhere (and while server rendering). */
export const useModKey = () =>
  useSyncExternalStore(
    () => () => {},
    () => (isApple() ? '⌘' : 'Ctrl'),
    () => 'Ctrl',
  );
