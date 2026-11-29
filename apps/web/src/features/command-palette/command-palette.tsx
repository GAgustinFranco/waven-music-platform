'use client';

import { useQuery } from '@tanstack/react-query';
import { Command } from 'cmdk';
import { CornerDownLeft, Play, Search } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useEffectEvent, useMemo, useRef, useState, type ReactNode } from 'react';
import { cn } from 'cn';
import { Dialog as DialogPrimitive } from 'radix-ui';
import { CoverImage } from '@/components/catalog/cover-image';
import { focusKind } from '@/features/player/shortcuts';
import { SEARCH_SOURCE } from '@/features/search/source';
import { useSessionReady } from '@/features/auth/use-session-ready';
import { meQuery } from '@/lib/api/queries';
import { MAX_QUERY_LENGTH, normalizeQuery, searchHref, searchQuery } from '@/lib/api/search';
import { usePlayerStore } from '@/stores/player.store';
import { filterActions, isPaletteShortcut, PALETTE_ACTIONS } from './actions';
import { setPaletteOpen, useModKey, usePaletteOpen } from './palette-state';
import { useT } from '@/lib/i18n/i18n-provider';

/** Same pace as the search page: skips most keystrokes, still feels instant. */
const DEBOUNCE_MS = 250;
const MAX_TRACKS = 4;
const MAX_MEDIA = 3;

/**
 * Global command palette (Ctrl+K / ⌘K, or "/"): searches the catalog grouped by
 * type and jumps to the main pages. A modal dialog with a combobox: arrows move,
 * Enter picks, Esc closes and focus goes back where it was (or to the new page).
 */
export function CommandPalette() {
  const t = useT();
  const open = usePaletteOpen();
  const router = useRouter();
  const [input, setInput] = useState('');
  const [query, setQuery] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  /** Set when a pick navigates, so focus lands on the new page instead of the opener. */
  const navigated = useRef(false);

  const change = (next: boolean) => {
    if (!next) {
      clearTimeout(timer.current);
      setInput('');
      setQuery('');
    }
    setPaletteOpen(next);
  };

  // "/" only opens; Ctrl+K / ⌘K toggles.
  const onShortcut = useEffectEvent((event: KeyboardEvent) => {
    if (isPaletteShortcut(event, focusKind(document.activeElement) === 'text')) {
      event.preventDefault();
      change(event.key === '/' || !open);
    }
  });

  useEffect(() => {
    window.addEventListener('keydown', onShortcut);
    return () => window.removeEventListener('keydown', onShortcut);
  }, []);

  useEffect(() => () => clearTimeout(timer.current), []);

  const ready = useSessionReady();
  const { data: me } = useQuery({ ...meQuery(), enabled: ready });
  const q = normalizeQuery(query);
  const search = useQuery({ ...searchQuery(q, 'all'), enabled: ready && open && q !== '' });
  const results = q === '' ? undefined : search.data;
  const playQueue = usePlayerStore((state) => state.playQueue);

  const localized = useMemo(
    () =>
      PALETTE_ACTIONS.map((action) => ({
        ...action,
        label: t.palette.actions[action.id],
        keywords: [action.label, ...action.keywords],
      })),
    [t],
  );
  const actions = filterActions(localized, input, me?.role === 'admin');
  const tracks = results?.tracks.slice(0, MAX_TRACKS) ?? [];
  const artists = results?.artists.slice(0, MAX_MEDIA) ?? [];
  const albums = results?.albums.slice(0, MAX_MEDIA) ?? [];
  const count = tracks.length + artists.length + albums.length;
  const settled = results !== undefined && !search.isPlaceholderData;
  const typed = normalizeQuery(input) !== '';

  // The highlighted item, in DOM order. It goes back to the first one whenever the
  // list changes, since cmdk keeps the old pick when results arrive later.
  const values = [
    ...tracks.map((track) => `track-${track.id}`),
    ...artists.map((artist) => `artist-${artist.id}`),
    ...albums.map((album) => `album-${album.id}`),
    ...actions.map((action) => `page-${action.id}`),
    ...(typed ? ['search-all'] : []),
  ];
  const listKey = values.join('|');
  const [selected, setSelected] = useState('');
  const [selectedFor, setSelectedFor] = useState('');
  if (listKey !== selectedFor) {
    setSelectedFor(listKey);
    setSelected(values[0] ?? '');
  }

  const go = (href: string) => {
    navigated.current = true;
    change(false);
    router.push(href);
  };

  return (
    <DialogPrimitive.Root open={open} onOpenChange={change}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="bg-scrim data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 fixed inset-0 z-50 backdrop-blur-sm duration-150" />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          onCloseAutoFocus={(event) => {
            if (navigated.current) {
              navigated.current = false;
              event.preventDefault();
              document.getElementById('main')?.focus({ preventScroll: true });
            }
          }}
          className={cn(
            'bg-popover text-popover-foreground ring-foreground/10 fixed top-[12vh] left-1/2 z-50 w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 overflow-hidden rounded-lg shadow-xl ring-1 outline-none',
            'data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 data-[state=open]:slide-in-from-top-2 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 duration-150',
          )}
        >
          <DialogPrimitive.Title className="sr-only">{t.palette.title}</DialogPrimitive.Title>
          <Command
            label={t.palette.label}
            shouldFilter={false}
            loop
            value={selected}
            onValueChange={setSelected}
          >
            <div className="border-border flex items-center gap-3 border-b px-4">
              <Search aria-hidden="true" className="text-muted-foreground size-5 shrink-0" />
              <Command.Input
                value={input}
                maxLength={MAX_QUERY_LENGTH}
                onValueChange={(value) => {
                  setInput(value);
                  clearTimeout(timer.current);
                  timer.current = setTimeout(() => setQuery(value), DEBOUNCE_MS);
                }}
                placeholder={t.palette.placeholder}
                aria-label={t.palette.placeholder}
                spellCheck={false}
                className="placeholder:text-muted-foreground h-14 min-w-0 flex-1 bg-transparent text-base outline-none"
              />
              <kbd className="border-border text-muted-foreground hidden rounded-sm border px-1.5 py-0.5 font-sans text-xs sm:inline">
                Esc
              </kbd>
            </div>

            <p role="status" className="sr-only">
              {settled ? (count === 0 ? t.palette.noResults(q) : t.count.results(count)) : ''}
            </p>

            <Command.List
              className={cn(
                'max-h-[min(60vh,28rem)] scroll-py-2 overflow-y-auto p-2',
                '[&_[cmdk-group-heading]]:text-muted-foreground [&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pt-3 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:tracking-wide [&_[cmdk-group-heading]]:uppercase',
                'ease-standard transition-opacity duration-150',
                search.isPlaceholderData && typed && 'opacity-75',
              )}
            >
              {typed && q !== '' && !results && search.isFetching ? (
                <Command.Loading>
                  <p className="text-muted-foreground px-3 py-6 text-center text-sm">
                    {t.palette.searching}
                  </p>
                </Command.Loading>
              ) : null}
              {typed && settled && count === 0 && actions.length === 0 ? (
                <p className="text-muted-foreground px-3 py-6 text-center text-sm">
                  {t.search.noResults(q)}
                </p>
              ) : null}

              {tracks.length > 0 ? (
                <Command.Group heading={t.search.types.track}>
                  {tracks.map((track, index) => (
                    <PaletteItem
                      key={track.id}
                      value={`track-${track.id}`}
                      onSelect={() => {
                        playQueue(results?.tracks ?? tracks, index, SEARCH_SOURCE);
                        change(false);
                      }}
                      media={
                        <CoverImage image={track.album.cover} sizes="40px" className="size-full" />
                      }
                      title={track.title}
                      subtitle={`${t.search.song} · ${track.artist.name}`}
                      hint={<Play aria-hidden="true" className="size-4" />}
                    />
                  ))}
                </Command.Group>
              ) : null}

              {artists.length > 0 ? (
                <Command.Group heading={t.search.types.artist}>
                  {artists.map((artist) => (
                    <PaletteItem
                      key={artist.id}
                      value={`artist-${artist.id}`}
                      onSelect={() => go(`/artists/${artist.id}`)}
                      media={
                        <CoverImage
                          image={artist.image}
                          sizes="40px"
                          shape="round"
                          className="size-full"
                        />
                      }
                      title={artist.name}
                      subtitle={t.catalog.artist}
                    />
                  ))}
                </Command.Group>
              ) : null}

              {albums.length > 0 ? (
                <Command.Group heading={t.search.types.album}>
                  {albums.map((album) => (
                    <PaletteItem
                      key={album.id}
                      value={`album-${album.id}`}
                      onSelect={() => go(`/albums/${album.id}`)}
                      media={<CoverImage image={album.cover} sizes="40px" className="size-full" />}
                      title={album.title}
                      subtitle={`${t.catalog.album} · ${album.artist.name}`}
                    />
                  ))}
                </Command.Group>
              ) : null}

              {actions.length > 0 ? (
                <Command.Group heading={typed ? t.palette.pages : t.palette.goTo}>
                  {actions.map((action) => (
                    <PaletteItem
                      key={action.id}
                      value={`page-${action.id}`}
                      onSelect={() => go(action.href)}
                      media={
                        <span className="bg-surface-2 text-muted-foreground flex size-full items-center justify-center rounded-md">
                          <action.icon aria-hidden="true" className="size-5" />
                        </span>
                      }
                      title={action.label}
                    />
                  ))}
                </Command.Group>
              ) : null}

              {typed ? (
                <Command.Group heading={t.nav.search}>
                  <PaletteItem
                    value="search-all"
                    onSelect={() => go(searchHref(input, 'all'))}
                    media={
                      <span className="bg-surface-2 text-muted-foreground flex size-full items-center justify-center rounded-md">
                        <Search aria-hidden="true" className="size-5" />
                      </span>
                    }
                    title={t.palette.seeAll(normalizeQuery(input))}
                  />
                </Command.Group>
              ) : null}
            </Command.List>

            <PaletteFooter />
          </Command>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

function PaletteItem({
  value,
  onSelect,
  media,
  title,
  subtitle,
  hint,
}: {
  value: string;
  onSelect: () => void;
  media: ReactNode;
  title: string;
  subtitle?: string;
  hint?: ReactNode;
}) {
  return (
    <Command.Item
      value={value}
      onSelect={onSelect}
      className="group/item data-[selected=true]:bg-elevated ease-standard flex cursor-pointer items-center gap-3 rounded-md px-3 py-2 transition-colors duration-150 data-[selected=true]:ring-brand data-[selected=true]:ring-2 data-[selected=true]:ring-inset"
    >
      <span className="size-10 shrink-0">{media}</span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium">{title}</span>
        {subtitle ? (
          <span className="text-muted-foreground block truncate text-xs">{subtitle}</span>
        ) : null}
      </span>
      <span
        aria-hidden="true"
        className="text-muted-foreground opacity-0 group-data-[selected=true]/item:opacity-100"
      >
        {hint ?? <CornerDownLeft className="size-4" />}
      </span>
    </Command.Item>
  );
}

function PaletteFooter() {
  const t = useT();
  const mod = useModKey();
  return (
    <div
      aria-hidden="true"
      className="border-border text-muted-foreground hidden items-center gap-4 border-t px-4 py-2 text-xs sm:flex"
    >
      <span>
        <Kbd>↑</Kbd> <Kbd>↓</Kbd> {t.palette.move}
      </span>
      <span>
        <Kbd>Enter</Kbd> {t.palette.select}
      </span>
      <span className="ml-auto">
        <Kbd>{mod}</Kbd> <Kbd>K</Kbd> {t.palette.toggle}
      </span>
    </div>
  );
}

export function Kbd({ children }: { children: ReactNode }) {
  return (
    <kbd className="border-border bg-surface-2 rounded-sm border px-1.5 py-0.5 font-sans text-xs">
      {children}
    </kbd>
  );
}
