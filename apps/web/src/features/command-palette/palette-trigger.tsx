'use client';

import { Search } from 'lucide-react';
import { Kbd } from './kbd';
import { preloadPalette } from './palette-host';
import { setPaletteOpen, useModKey } from './palette-state';
import { useT } from '@/lib/i18n/i18n-provider';

/** Opens the command palette from the header; its shortcut is shown next to the label. */
export function PaletteTrigger() {
  const t = useT();
  const mod = useModKey();
  return (
    <button
      type="button"
      aria-label={t.nav.search}
      aria-haspopup="dialog"
      aria-keyshortcuts="Control+K Meta+K"
      onClick={() => setPaletteOpen(true)}
      onPointerEnter={preloadPalette}
      onFocus={preloadPalette}
      className="bg-surface-2 text-muted-foreground hover:text-foreground hover:bg-elevated ease-standard flex h-9 items-center gap-2 rounded-full px-2.5 text-sm transition-colors duration-150 sm:px-3"
    >
      <Search aria-hidden="true" className="size-4" />
      <span className="sr-only sm:not-sr-only">{t.nav.search}</span>
      <span aria-hidden="true" className="hidden items-center gap-1 lg:flex">
        <Kbd>{mod}</Kbd>
        <Kbd>K</Kbd>
      </span>
    </button>
  );
}
