'use client';

import { useQuery } from '@tanstack/react-query';
import { CircleCheck, CirclePlus, ListMusic } from 'lucide-react';
import { useParams } from 'next/navigation';
import { toast } from 'sonner';
import { cn } from 'cn';
import {
  COVER_CLASS,
  COVER_SIZES,
  DominantHeader,
  DominantHeaderSkeleton,
} from '@/components/catalog/dominant-header';
import { EmptyState, ErrorState, LoadingStatus } from '@/components/catalog/states';
import { TrackList, TrackListSkeleton, TrackRow } from '@/components/catalog/track-row';
import { PlaylistCover } from '@/components/library/playlist-cover';
import { PlayCollectionButton } from '@/components/player/play-collection-button';
import { Button } from '@/components/ui/button';
import { useSessionReady } from '@/features/auth/use-session-ready';
import { NotFoundState } from '@/features/catalog/not-found-state';
import { useLikedSet } from '@/features/library/use-liked';
import { isNotFound } from '@/lib/api/catalog';
import { type ExplorePlaylistDetail, explorePlaylistQuery } from '@/lib/api/explore';
import { formatTotalDuration } from '@/lib/format';
import { useT } from '@/lib/i18n/i18n-provider';
import { type PlaySource, usePlayerStore } from '@/stores/player.store';
import { editorialCopy } from './editorial-copy';
import { useToggleSavedPlaylist } from './mutations';

export function EditorialPlaylistView() {
  const { slug } = useParams<{ slug: string }>();
  const t = useT();
  const ready = useSessionReady();
  const { data, isPending, isError, error, refetch, isRefetching } = useQuery({
    ...explorePlaylistQuery(slug),
    enabled: ready,
  });

  if (isNotFound(error)) {
    return <NotFoundState kind="playlist" />;
  }

  if (isPending) {
    return (
      <>
        <LoadingStatus label={t.explore.loadingPlaylist} />
        <DominantHeaderSkeleton />
        <div className="px-gutter lg:px-gutter-lg pt-6">
          <TrackListSkeleton count={8} />
        </div>
      </>
    );
  }

  if (isError) {
    return (
      <div className="px-gutter lg:px-gutter-lg pt-20">
        <ErrorState as="h1" onRetry={() => void refetch()} retrying={isRefetching} />
      </div>
    );
  }

  return <EditorialPlaylist playlist={data} />;
}

function EditorialPlaylist({ playlist }: { playlist: ExplorePlaylistDetail }) {
  const t = useT();
  const { name, description } = editorialCopy(playlist.slug, t);
  const playQueue = usePlayerStore((state) => state.playQueue);
  const liked = useLikedSet(playlist.tracks.map((track) => track.id));
  // Not a user playlist, so the player treats it like any other mixed list.
  const source: PlaySource = { context: 'other', id: null };
  const hasTracks = playlist.tracks.length > 0;

  return (
    <>
      <title>{`${name} · Waven`}</title>
      <DominantHeader
        kind={t.explore.kind}
        title={name}
        image={null}
        dominantColor={null}
        cover={
          <PlaylistCover
            covers={playlist.covers}
            sizes={COVER_SIZES}
            priority
            className={COVER_CLASS}
          />
        }
        play={
          hasTracks ? (
            <PlayCollectionButton tracks={playlist.tracks} source={source} label={name} size="sm" />
          ) : null
        }
      >
        <p className="text-muted-foreground mb-1 line-clamp-2">{description}</p>
        <p className="flex flex-wrap items-center gap-x-1.5">
          <span>{t.count.tracks(playlist.tracks.length)}</span>
          {hasTracks ? (
            <>
              <span aria-hidden="true">·</span>
              <span>{formatTotalDuration(playlist.durationMs, t)}</span>
            </>
          ) : null}
        </p>
      </DominantHeader>

      <div className="px-gutter lg:px-gutter-lg flex flex-col gap-4 pt-6">
        <div className="flex items-center gap-2">
          {hasTracks ? (
            <PlayCollectionButton tracks={playlist.tracks} source={source} label={name} />
          ) : null}
          <SaveButton playlist={playlist} name={name} />
        </div>

        {hasTracks ? (
          <TrackList label={t.explore.tracks(name)}>
            {playlist.tracks.map((track, index) => (
              <TrackRow
                key={track.id}
                track={track}
                position={index + 1}
                showCover
                showAlbum
                onPlay={() => playQueue(playlist.tracks, index, source)}
                liked={liked?.has(track.id)}
              />
            ))}
          </TrackList>
        ) : (
          <EmptyState
            icon={ListMusic}
            title={t.explore.playlistEmpty}
            description={t.catalog.checkBackSoon}
          />
        )}
      </div>
    </>
  );
}

function SaveButton({ playlist, name }: { playlist: ExplorePlaylistDetail; name: string }) {
  const t = useT();
  const toggle = useToggleSavedPlaylist();
  const Icon = playlist.saved ? CircleCheck : CirclePlus;
  const label = playlist.saved ? t.explore.unsave(name) : t.explore.save(name);

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-lg"
      aria-label={label}
      title={label}
      onClick={() => {
        const saved = !playlist.saved;
        toggle.mutate(
          { playlist, saved },
          {
            onSuccess: () => toast.success(saved ? t.explore.saved(name) : t.explore.removed(name)),
            onError: () => toast.error(t.explore.saveError),
          },
        );
      }}
      className={cn(
        'hover:text-foreground',
        playlist.saved ? 'text-brand hover:text-brand' : 'text-muted-foreground',
      )}
    >
      <Icon aria-hidden="true" className="size-7" />
    </Button>
  );
}
