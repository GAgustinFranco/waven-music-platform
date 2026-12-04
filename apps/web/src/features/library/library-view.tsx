'use client';

import { useQuery } from '@tanstack/react-query';
import { History, Plus } from 'lucide-react';
import {
  MEDIA_CARD_SIZES,
  MediaCard,
  MediaGrid,
  MediaGridSkeleton,
} from '@/components/catalog/media-card';
import { ErrorState, LoadingStatus } from '@/components/catalog/states';
import { LikedSongsCover, PlaylistCover } from '@/components/library/playlist-cover';
import { Button } from '@/components/ui/button';
import { useSessionReady } from '@/features/auth/use-session-ready';
import { savedPlaylistsQuery } from '@/lib/api/explore';
import { myPlaylistsQuery } from '@/lib/api/library';
import { editorialCopy } from '@/features/explore/editorial-copy';
import { useLibrary } from './library-provider';
import { useT } from '@/lib/i18n/i18n-provider';
import { playlistDisplayName } from './playlist-name';

export function LibraryView() {
  const t = useT();
  const ready = useSessionReady();
  const { data, isPending, isError, refetch, isRefetching } = useQuery({
    ...myPlaylistsQuery(),
    enabled: ready,
  });
  // Saved Explore playlists are extra: the grid does not wait for them or fail with them.
  const saved = useQuery({ ...savedPlaylistsQuery(), enabled: ready }).data?.items;
  const { createPlaylist, creating } = useLibrary();

  return (
    <div className="px-gutter lg:px-gutter-lg flex flex-col gap-8 pt-20">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-bold tracking-tight">{t.library.title}</h1>
        <Button
          type="button"
          variant="secondary"
          size="lg"
          disabled={creating}
          onClick={() => createPlaylist()}
        >
          <Plus aria-hidden="true" />
          {t.library.createPlaylist}
        </Button>
      </div>

      {isPending ? (
        <>
          <LoadingStatus label={t.library.loading} />
          <MediaGridSkeleton />
        </>
      ) : isError ? (
        <ErrorState onRetry={() => void refetch()} retrying={isRefetching} />
      ) : (
        <MediaGrid label={t.library.playlists}>
          <li>
            <MediaCard
              href="/favorites"
              title={t.library.likedSongs}
              subtitle={t.library.likedSongsSubtitle}
              image={null}
              cover={<LikedSongsCover className="w-full shadow-md" />}
            />
          </li>
          <li>
            <MediaCard
              href="/history"
              title={t.history.title}
              subtitle={t.library.historySubtitle}
              image={null}
              cover={
                <div className="bg-surface-2 text-muted-foreground flex aspect-square w-full items-center justify-center rounded-md shadow-md">
                  <History aria-hidden="true" className="size-1/3" />
                </div>
              }
            />
          </li>
          {saved?.map((playlist) => (
            <li key={playlist.slug}>
              <MediaCard
                href={`/explore/${playlist.slug}`}
                title={editorialCopy(playlist.slug, t).name}
                subtitle={`${t.explore.kind} · ${t.count.tracks(playlist.trackCount)}`}
                image={null}
                cover={
                  <PlaylistCover
                    covers={playlist.covers}
                    sizes={MEDIA_CARD_SIZES}
                    className="w-full shadow-md"
                  />
                }
              />
            </li>
          ))}
          {data.items.map((playlist) => (
            <li key={playlist.id}>
              <MediaCard
                href={`/playlists/${playlist.id}`}
                title={playlistDisplayName(playlist.name, t)}
                subtitle={`${t.library.playlist} · ${t.count.tracks(playlist.trackCount)}`}
                image={null}
                cover={
                  <PlaylistCover
                    covers={playlist.covers}
                    sizes={MEDIA_CARD_SIZES}
                    className="w-full shadow-md"
                  />
                }
              />
            </li>
          ))}
        </MediaGrid>
      )}
    </div>
  );
}
