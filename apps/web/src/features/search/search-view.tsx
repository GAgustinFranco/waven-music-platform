'use client';

import { useQuery } from '@tanstack/react-query';
import { Search, SearchX } from 'lucide-react';
import { motion } from 'motion/react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { cn } from 'cn';
import { MediaCard, MediaGrid, MediaGridSkeleton } from '@/components/catalog/media-card';
import { Section } from '@/components/catalog/section';
import { EmptyState, ErrorState, LoadingStatus } from '@/components/catalog/states';
import { TrackList, TrackListSkeleton, TrackRow } from '@/components/catalog/track-row';
import { Skeleton } from '@/components/ui/skeleton';
import { useSessionReady } from '@/features/auth/use-session-ready';
import { Kbd } from '@/features/command-palette/command-palette';
import { useModKey } from '@/features/command-palette/palette-state';
import { useLikedSet } from '@/features/library/use-liked';
import type { Track } from '@/lib/api/catalog';
import {
  isSearchType,
  MAX_QUERY_LENGTH,
  normalizeQuery,
  searchHref,
  searchQuery,
  type SearchResults,
  type SearchType,
} from '@/lib/api/search';
import { releaseYear } from '@/lib/format';
import { DURATION, EASE_STANDARD } from '@/lib/motion';
import { usePlayerStore } from '@/stores/player.store';
import { SEARCH_SOURCE } from './source';
import { TopResultCard } from './top-result-card';
import { useT } from '@/lib/i18n/i18n-provider';

/** Long enough to skip most keystrokes, short enough to feel instant. */
const DEBOUNCE_MS = 250;
/** Songs next to the top result on "All". */
const ALL_TRACKS = 4;
/** Delay between result sections as they come in. */
const SECTION_STAGGER_S = 0.06;

const TYPES: readonly SearchType[] = ['all', 'track', 'album', 'artist'];

/**
 * Search as you type (US-10). The URL (`?q=&type=`) is the source of truth, so
 * results survive reloads and can be shared; the input writes to it debounced,
 * with `replace` so typing does not fill the back stack.
 */
export function SearchView() {
  const t = useT();
  const router = useRouter();
  const params = useSearchParams();
  const urlQuery = params.get('q') ?? '';
  const typeParam = params.get('type');
  const type: SearchType = isSearchType(typeParam) ? typeParam : 'all';
  const q = normalizeQuery(urlQuery);

  const [input, setInput] = useState(urlQuery);
  /** The query this view last wrote to the URL, to tell its own updates from navigation. */
  const written = useRef(q);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const inputId = useId();

  // Back/forward or a link changed the URL: show that query instead.
  useEffect(() => {
    if (q !== written.current) {
      clearTimeout(timer.current);
      written.current = q;
      setInput(q);
    }
  }, [q]);

  useEffect(() => () => clearTimeout(timer.current), []);

  const write = (value: string, nextType: SearchType) => {
    clearTimeout(timer.current);
    written.current = normalizeQuery(value);
    router.replace(searchHref(value, nextType), { scroll: false });
  };

  const ready = useSessionReady();
  const query = useQuery({ ...searchQuery(q, type), enabled: ready && q !== '' });
  const data = q === '' ? undefined : query.data;

  return (
    <div className="px-gutter lg:px-gutter-lg flex flex-col gap-8 pt-20">
      <h1 className="sr-only">{t.nav.search}</h1>
      <div className="flex flex-col gap-4">
        <form
          role="search"
          onSubmit={(event) => {
            event.preventDefault();
            write(input, type);
          }}
        >
          <label htmlFor={inputId} className="sr-only">
            {t.search.placeholder}
          </label>
          <div className="relative max-w-xl">
            <Search
              aria-hidden="true"
              className="text-muted-foreground pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2"
            />
            <input
              id={inputId}
              type="search"
              value={input}
              maxLength={MAX_QUERY_LENGTH}
              autoComplete="off"
              spellCheck={false}
              enterKeyHint="search"
              placeholder={t.search.placeholder}
              onChange={(event) => {
                const value = event.target.value;
                setInput(value);
                clearTimeout(timer.current);
                timer.current = setTimeout(() => write(value, type), DEBOUNCE_MS);
              }}
              className="bg-surface-2 border-input text-foreground placeholder:text-muted-foreground h-12 w-full rounded-full border pr-4 pl-12 text-base"
            />
          </div>
        </form>

        <div role="group" aria-label={t.search.filter} className="flex flex-wrap gap-2">
          {TYPES.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={option === type}
              onClick={() => write(input, option)}
              className={cn(
                'ease-standard rounded-full px-3 py-1.5 text-sm font-medium transition-colors duration-150',
                option === type
                  ? 'bg-foreground text-background'
                  : 'bg-surface-2 text-foreground hover:bg-elevated',
              )}
            >
              {t.search.types[option]}
            </button>
          ))}
        </div>
      </div>

      {q === '' ? (
        <EmptyState
          icon={Search}
          title={t.search.emptyTitle}
          description={t.search.emptyDescription}
        >
          <PaletteHint />
        </EmptyState>
      ) : query.isError && !data ? (
        <ErrorState onRetry={() => void query.refetch()} retrying={query.isRefetching} />
      ) : !data ? (
        <>
          <LoadingStatus label={t.search.searching(q)} />
          <ResultsSkeleton type={type} />
        </>
      ) : (
        <div
          aria-busy={query.isPlaceholderData || undefined}
          className={cn(
            'ease-standard transition-opacity duration-150',
            query.isPlaceholderData && 'opacity-75',
          )}
        >
          <Results results={data} q={q} type={type} settled={!query.isPlaceholderData} />
        </div>
      )}
    </div>
  );
}

function Results({
  results,
  q,
  type,
  settled,
}: {
  results: SearchResults;
  q: string;
  type: SearchType;
  settled: boolean;
}) {
  const t = useT();
  const playQueue = usePlayerStore((state) => state.playQueue);
  const { tracks, albums, artists, topResult } = results;
  const shownTracks = type === 'all' ? tracks.slice(0, ALL_TRACKS) : tracks;
  const liked = useLikedSet(shownTracks.map((track) => track.id));
  const count = tracks.length + albums.length + artists.length;
  const topTrack =
    topResult?.type === 'track' ? tracks.find((track) => track.id === topResult.id) : null;
  // Playing the top song queues the other results after it.
  const topQueue = useMemo<Track[]>(
    () => (topTrack ? [topTrack, ...tracks.filter((track) => track.id !== topTrack.id)] : []),
    [topTrack, tracks],
  );

  const announcement = settled ? (
    <p role="status" className="sr-only">
      {t.search.announce(count, q)}
    </p>
  ) : null;

  if (count === 0) {
    return (
      <>
        {announcement}
        <EmptyState
          icon={SearchX}
          title={t.search.noResults(q)}
          description={t.search.noResultsDescription}
        />
      </>
    );
  }

  const songs =
    shownTracks.length > 0 ? (
      <Section id="search-songs" title={t.search.types.track}>
        <TrackList label={t.search.types.track}>
          {shownTracks.map((track, index) => (
            <TrackRow
              key={track.id}
              track={track}
              position={index + 1}
              showCover
              showAlbum={type !== 'all'}
              onPlay={() => playQueue(tracks, index, SEARCH_SOURCE)}
              liked={liked?.has(track.id)}
            />
          ))}
        </TrackList>
      </Section>
    ) : null;

  // New results (not the same ones settling) slide in section by section.
  const resultKey = [...tracks, ...albums, ...artists]
    .slice(0, 6)
    .map((item) => item.id)
    .join();
  const blocks: ReactNode[] = [
    type === 'all' && topResult ? (
      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <Section id="search-top" title={t.search.topResult}>
          <TopResultCard top={topResult} results={results} queue={topQueue} />
        </Section>
        {songs}
      </div>
    ) : (
      songs
    ),
    artists.length > 0 ? (
      <Section id="search-artists" title={t.search.types.artist}>
        <MediaGrid label={t.search.types.artist}>
          {artists.map((artist) => (
            <li key={artist.id}>
              <MediaCard
                href={`/artists/${artist.id}`}
                title={artist.name}
                subtitle={t.catalog.artist}
                image={artist.image}
                shape="round"
              />
            </li>
          ))}
        </MediaGrid>
      </Section>
    ) : null,
    albums.length > 0 ? (
      <Section id="search-albums" title={t.search.types.album}>
        <MediaGrid label={t.search.types.album}>
          {albums.map((album) => (
            <li key={album.id}>
              <MediaCard
                href={`/albums/${album.id}`}
                title={album.title}
                subtitle={[releaseYear(album.releaseDate), album.artist.name]
                  .filter(Boolean)
                  .join(' · ')}
                image={album.cover}
              />
            </li>
          ))}
        </MediaGrid>
      </Section>
    ) : null,
  ].filter(Boolean);

  return (
    <div className="flex flex-col gap-10">
      {announcement}
      {blocks.map((node, index) => (
        <Reveal key={`${resultKey}-${index}`} index={index}>
          {node}
        </Reveal>
      ))}
    </div>
  );
}

function Reveal({ index, children }: { index: number; children: ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: DURATION.panel,
        ease: EASE_STANDARD,
        delay: index * SECTION_STAGGER_S,
      }}
    >
      {children}
    </motion.div>
  );
}

/** Points to the command palette, which searches from any page. */
function PaletteHint() {
  const t = useT();
  const mod = useModKey();
  return (
    <p className="text-muted-foreground flex items-center gap-1.5 text-xs">
      {t.search.tipBefore} <Kbd>{mod}</Kbd>
      <Kbd>K</Kbd> {t.search.tipAfter}
    </p>
  );
}

function ResultsSkeleton({ type }: { type: SearchType }) {
  return (
    <div aria-hidden="true" className="flex flex-col gap-10">
      {type === 'all' ? (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <Skeleton className="h-56 w-full rounded-md" />
          <TrackListSkeleton count={ALL_TRACKS} />
        </div>
      ) : type === 'track' ? (
        <TrackListSkeleton count={8} />
      ) : null}
      {type !== 'track' ? (
        <MediaGridSkeleton shape={type === 'artist' ? 'round' : 'square'} />
      ) : null}
    </div>
  );
}
