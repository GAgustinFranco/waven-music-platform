'use client';

import { useInfiniteQuery } from '@tanstack/react-query';
import { History, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useRef } from 'react';
import { toast } from 'sonner';
import { Section } from '@/components/catalog/section';
import { EmptyState, ErrorState, LoadingStatus } from '@/components/catalog/states';
import { TrackList, TrackListSkeleton, TrackRow } from '@/components/catalog/track-row';
import { PlayCollectionButton } from '@/components/player/play-collection-button';
import { Button } from '@/components/ui/button';
import { DropdownMenuItem } from '@/components/ui/dropdown-menu';
import { useSessionReady } from '@/features/auth/use-session-ready';
import { useLikedSet } from '@/features/library/use-liked';
import type { Track } from '@/lib/api/catalog';
import { historyQuery } from '@/lib/api/history';
import { staggerDelay } from '@/lib/motion';
import { type PlaySource, usePlayerStore } from '@/stores/player.store';
import { groupByDay } from './group-by-day';
import { useRemoveHistoryEntry } from './use-remove-history-entry';
import { useLocale, useT } from '@/lib/i18n/i18n-provider';

const SOURCE: PlaySource = { context: 'other', id: null };

/** Every play, newest first, grouped by day (US-13). One row per play. */
export function HistoryView() {
  const t = useT();
  const locale = useLocale();
  const ready = useSessionReady();
  const query = useInfiniteQuery({ ...historyQuery(), enabled: ready });
  const playQueue = usePlayerStore((state) => state.playQueue);
  const remove = useRemoveHistoryEntry();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const entries = useMemo(
    () => query.data?.pages.flatMap((page) => page.items) ?? [],
    [query.data],
  );
  const groups = useMemo(() => groupByDay(entries, t, locale), [entries, t, locale]);
  const liked = useLikedSet(entries.map((entry) => entry.track.id));
  // The queue replays the history as listed, skipping unavailable tracks.
  const { tracks, queueIndex } = useMemo(() => {
    const playable: Track[] = [];
    const indexByEntry = new Map<string, number>();
    for (const entry of entries) {
      if (entry.available) {
        indexByEntry.set(entry.id, playable.length);
        playable.push(entry.track);
      }
    }
    return { tracks: playable, queueIndex: indexByEntry };
  }, [entries]);

  const header = (
    <div className="flex flex-wrap items-center gap-4">
      {tracks.length > 0 ? (
        <PlayCollectionButton tracks={tracks} source={SOURCE} label={t.history.playLabel} />
      ) : null}
      <h1 ref={headingRef} tabIndex={-1} className="text-3xl font-bold tracking-tight outline-none">
        {t.history.title}
      </h1>
    </div>
  );

  if (query.isPending) {
    return (
      <div className="px-gutter lg:px-gutter-lg flex flex-col gap-8 pt-20">
        <LoadingStatus label={t.history.loading} />
        {header}
        <TrackListSkeleton count={8} shimmer />
      </div>
    );
  }

  if (query.isError) {
    return (
      <div className="px-gutter lg:px-gutter-lg pt-20">
        <ErrorState as="h1" onRetry={() => void query.refetch()} retrying={query.isRefetching} />
      </div>
    );
  }

  return (
    <div className="px-gutter lg:px-gutter-lg flex flex-col gap-8 pt-20">
      {header}
      {groups.length > 0 ? (
        <>
          {/* Each day rises a beat after the one above, then its rows one after another. */}
          {groups.map((group, groupIndex) => (
            <div
              key={group.key}
              className="motion-safe:animate-rise"
              style={{ animationDelay: `${staggerDelay(groupIndex * 2)}ms` }}
            >
              <Section id={`history-${group.key}`} title={group.label}>
                <TrackList label={group.label}>
                  {group.entries.map((entry, index) => (
                    <TrackRow
                      key={entry.id}
                      track={entry.track}
                      position={group.start + index + 1}
                      className="motion-safe:animate-rise"
                      style={{ animationDelay: `${staggerDelay(groupIndex * 2 + index + 1)}ms` }}
                      showCover
                      showAlbum
                      unavailable={!entry.available}
                      liked={liked?.has(entry.track.id)}
                      menuItems={
                        <DropdownMenuItem
                          variant="destructive"
                          onSelect={() => {
                            remove.mutate(entry.id, {
                              onSuccess: () => toast.success(t.history.removed(entry.track.title)),
                              onError: () => toast.error(t.history.removeError),
                            });
                            // The row (and the menu's trigger) leaves at once, so focus
                            // lands on the heading instead of falling back to <body>.
                            requestAnimationFrame(() => headingRef.current?.focus());
                          }}
                        >
                          <Trash2 aria-hidden="true" />
                          {t.history.remove}
                        </DropdownMenuItem>
                      }
                      onPlay={() => {
                        const start = queueIndex.get(entry.id);
                        if (start !== undefined) {
                          playQueue(tracks, start, SOURCE);
                        }
                      }}
                    />
                  ))}
                </TrackList>
              </Section>
            </div>
          ))}
          {query.hasNextPage ? (
            <Button
              variant="secondary"
              className="self-center"
              disabled={query.isFetchingNextPage}
              onClick={() => void query.fetchNextPage()}
            >
              {query.isFetchingNextPage ? t.common.loading : t.common.showMore}
            </Button>
          ) : null}
        </>
      ) : (
        <EmptyState
          icon={History}
          title={t.history.emptyTitle}
          description={t.history.emptyDescription}
        >
          <Button asChild variant="secondary">
            <Link href="/search">{t.history.findSomething}</Link>
          </Button>
        </EmptyState>
      )}
    </div>
  );
}
