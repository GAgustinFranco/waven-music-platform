'use client';

import { Search } from 'lucide-react';
import { cn } from 'cn';
import { Kbd } from './kbd';
import { preloadPalette } from './palette-host';
import { setPaletteOpen, useModKey } from './palette-state';
import { useT } from '@/lib/i18n/i18n-provider';

/**
 * Opens the command palette from the header. From tablet up it looks like a
 * search field (placeholder and shortcut) centered in the header; on phones it
 * shrinks to an icon button (docs/SPEC.md, Assumptions).
 */
export function PaletteTrigger({ className }: { className?: string }) {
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
      className={cn(
        'bg-surface-2 text-muted-foreground hover:text-foreground hover:bg-elevated ease-standard flex h-9 items-center gap-2 rounded-full px-2.5 text-sm transition-colors duration-150 sm:px-3',
        'md:border-border md:hover:border-input md:h-10 md:w-full md:border md:px-4',
        className,
      )}
    >
      <Search aria-hidden="true" className="size-4 shrink-0 md:size-[1.125rem]" />
      <span className="sr-only sm:not-sr-only md:sr-only">{t.nav.search}</span>
      <span aria-hidden="true" className="hidden min-w-0 truncate md:inline">
        {t.nav.searchPlaceholder}
      </span>
      <span aria-hidden="true" className="ml-auto hidden shrink-0 items-center gap-1 md:flex">
        <Kbd>{mod}</Kbd>
        <Kbd>K</Kbd>
      </span>
    </button>
  );
}
