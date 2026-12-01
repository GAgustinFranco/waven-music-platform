'use client';

import { lazy, Suspense, useEffect, useEffectEvent, useState } from 'react';
import { focusKind } from '@/features/player/shortcuts';
import { isPaletteShortcut } from './actions';
import { setPaletteOpen, usePaletteOpen } from './palette-state';

const loadPalette = () => import('./command-palette');

const CommandPalette = lazy(() =>
  loadPalette().then((module) => ({ default: module.CommandPalette })),
);

/** Starts downloading the palette ahead of time (on hover or focus of a trigger). */
export function preloadPalette(): void {
  void loadPalette();
}

/**
 * Keeps the command palette (cmdk and its dialog) out of the app shell's bundle:
 * it is downloaded the first time it opens. The shortcuts live here, so Ctrl+K,
 * ⌘K and "/" work before it has loaded. Every opening mounts a fresh palette,
 * so it always starts empty, however it was closed.
 */
export function PaletteHost() {
  const open = usePaletteOpen();
  const [openings, setOpenings] = useState(0);
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setOpenings((count) => count + 1);
    }
  }

  // "/" only opens; Ctrl+K / ⌘K toggles.
  const onShortcut = useEffectEvent((event: KeyboardEvent) => {
    if (isPaletteShortcut(event, focusKind(document.activeElement) === 'text')) {
      event.preventDefault();
      setPaletteOpen(event.key === '/' || !open);
    }
  });

  useEffect(() => {
    window.addEventListener('keydown', onShortcut);
    return () => window.removeEventListener('keydown', onShortcut);
  }, []);

  if (openings === 0) {
    return null;
  }
  return (
    <Suspense fallback={null}>
      <CommandPalette key={openings} />
    </Suspense>
  );
}
