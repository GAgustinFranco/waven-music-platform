'use client';

import { useQuery } from '@tanstack/react-query';
import { Disc3, ListMusic } from 'lucide-react';
import { useParams } from 'next/navigation';
import { DominantHeader, DominantHeaderSkeleton } from '@/components/catalog/dominant-header';
import { MediaCard, MediaGrid, MediaGridSkeleton } from '@/components/catalog/media-card';
import { Section } from '@/components/catalog/section';
import { EmptyState, ErrorState, LoadingStatus } from '@/components/catalog/states';
import { TrackList, TrackListSkeleton, TrackRow } from '@/components/catalog/track-row';
import { PlayCollectionButton } from '@/components/player/play-collection-button';
import { useSessionReady } from '@/features/auth/use-session-ready';
import { useLikedSet } from '@/features/library/use-liked';
import { artistQuery, isNotFound, isUuid } from '@/lib/api/catalog';
import { releaseYear } from '@/lib/format';
import { coverTransitionName } from '@/lib/view-transition';
import { type PlaySource, usePlayerStore } from '@/stores/player.store';
import { NotFoundState } from './not-found-state';
import { useT } from '@/lib/i18n/i18n-provider';

export function ArtistView() {
  const { id } = useParams<{ id: string }>();
  const validId = isUuid(id);
  const t = useT();
  const ready = useSessionReady();
  const { data, isPending, isError, error, refetch, isRefetching } = useQuery({
    ...artistQuery(id),
    enabled: ready && validId,
  });
  const playQueue = usePlayerStore((state) => state.playQueue);
  const liked = useLikedSet(data?.popularTracks.map((track) => track.id) ?? []);

  if (!validId || isNotFound(error)) {
    return <NotFoundState kind="artist" />;
  }

  if (isPending) {
    return (
      <>
        <LoadingStatus label={t.catalog.loadingArtist} />
        <DominantHeaderSkeleton shape="round" />
        <div className="px-gutter lg:px-gutter-lg flex flex-col gap-10 pt-6">
          <TrackListSkeleton />
          <MediaGridSkeleton />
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

  // Artists have no color of their own: borrow the latest album's.
  const headerColor = data.albums.find((album) => album.dominantColor)?.dominantColor ?? null;
  const source: PlaySource = { context: 'artist', id: data.id };

  return (
    <>
      <title>{`${data.name} · Waven`}</title>
      <DominantHeader
        kind={t.catalog.artist}
        title={data.name}
        transitionName={coverTransitionName('artist', data.id)}
        image={data.image}
        imageShape="round"
        dominantColor={headerColor}
        play={
          data.popularTracks.length > 0 ? (
            <PlayCollectionButton
              tracks={data.popularTracks}
              source={source}
              label={data.name}
              size="sm"
            />
          ) : null
        }
      >
        <p>{t.count.albums(data.albums.length)}</p>
      </DominantHeader>

      <div className="px-gutter lg:px-gutter-lg flex flex-col gap-10 pt-6">
        {data.popularTracks.length > 0 ? (
          <PlayCollectionButton tracks={data.popularTracks} source={source} label={data.name} />
        ) : null}

        <Section id="popular" title={t.catalog.popular}>
          {data.popularTracks.length > 0 ? (
            <TrackList label={t.catalog.popularBy(data.name)}>
              {data.popularTracks.map((track, index) => (
                <TrackRow
                  key={track.id}
                  track={track}
                  position={index + 1}
                  showCover
                  showAlbum
                  showArtist={false}
                  onPlay={() => playQueue(data.popularTracks, index, source)}
                  liked={liked?.has(track.id)}
                />
              ))}
            </TrackList>
          ) : (
            <EmptyState icon={ListMusic} as="h3" title={t.catalog.noTracks} />
          )}
        </Section>

        <Section id="albums" title={t.catalog.albums}>
          {data.albums.length > 0 ? (
            <MediaGrid label={t.catalog.albumsBy(data.name)}>
              {data.albums.map((album) => (
                <li key={album.id}>
                  <MediaCard
                    href={`/albums/${album.id}`}
                    title={album.title}
                    subtitle={releaseYear(album.releaseDate) ?? t.catalog.album}
                    image={album.cover}
                  />
                </li>
              ))}
            </MediaGrid>
          ) : (
            <EmptyState icon={Disc3} as="h3" title={t.catalog.noAlbums} />
          )}
        </Section>

        {data.bio ? (
          <Section id="about" title={t.catalog.about}>
            <p className="text-muted-foreground max-w-prose text-base whitespace-pre-line">
              {data.bio}
            </p>
          </Section>
        ) : null}
      </div>
    </>
  );
}
