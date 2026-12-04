'use client';

import { useQuery } from '@tanstack/react-query';
import { Disc3, History, ListMusic } from 'lucide-react';
import Link from 'next/link';
import { MediaCard } from '@/components/catalog/media-card';
import { MediaCarousel, MediaCarouselSkeleton } from '@/components/catalog/media-carousel';
import { Section } from '@/components/catalog/section';
import { EmptyState, ErrorState, LoadingStatus } from '@/components/catalog/states';
import { TrackList, TrackListSkeleton, TrackRow } from '@/components/catalog/track-row';
import { useSessionReady } from '@/features/auth/use-session-ready';
import { ExploreShelf } from '@/features/explore/explore-shelf';
import { useLikedSet } from '@/features/library/use-liked';
import { type HeroPick, HomeHero } from './hero/home-hero';
import { homeQuery } from '@/lib/api/catalog';
import { releaseYear } from '@/lib/format';
import { type PlaySource, usePlayerStore } from '@/stores/player.store';
import { useT } from '@/lib/i18n/i18n-provider';

const HOME: PlaySource = { context: 'home', id: null };

export function HomeView() {
  const t = useT();
  const ready = useSessionReady();
  const { data, isPending, isError, refetch, isRefetching } = useQuery({
    ...homeQuery(),
    enabled: ready,
  });
  const playQueue = usePlayerStore((state) => state.playQueue);
  const liked = useLikedSet(
    [...(data?.popularTracks ?? []), ...(data?.recentlyPlayed ?? [])].map((track) => track.id),
  );

  const resume = (data?.recentlyPlayed.length ?? 0) > 0;
  const picks: HeroPick[] = resume
    ? uniqueAlbums((data?.recentlyPlayed ?? []).map((track) => track.album))
    : (data?.newReleases ?? []).slice(0, 3).map(({ id, title, cover }) => ({ id, title, cover }));

  return (
    <div className="flex flex-col">
      <HomeHero picks={picks} resume={resume} />
      <div className="px-gutter lg:px-gutter-lg flex flex-col gap-10 pt-4">
        {isPending ? (
          <>
            <LoadingStatus label={t.home.loading} />
            <Section id="new-releases" title={t.home.newReleases}>
              <MediaCarouselSkeleton />
            </Section>
            <Section id="popular" title={t.home.popularTracks}>
              <TrackListSkeleton />
            </Section>
          </>
        ) : isError ? (
          <ErrorState onRetry={() => void refetch()} retrying={isRefetching} />
        ) : (
          <>
            <Section id="new-releases" title={t.home.newReleases}>
              {data.newReleases.length > 0 ? (
                <MediaCarousel label={t.home.newReleases}>
                  {data.newReleases.map((album) => (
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
                </MediaCarousel>
              ) : (
                <EmptyState
                  icon={Disc3}
                  as="h3"
                  title={t.home.noReleases}
                  description={t.home.noReleasesDescription}
                />
              )}
            </Section>

            <ExploreShelf />

            <Section id="popular" title={t.home.popularTracks}>
              {data.popularTracks.length > 0 ? (
                <TrackList label={t.home.popularTracks}>
                  {data.popularTracks.map((track, index) => (
                    <TrackRow
                      key={track.id}
                      track={track}
                      position={index + 1}
                      showCover
                      showAlbum
                      onPlay={() => playQueue(data.popularTracks, index, HOME)}
                      liked={liked?.has(track.id)}
                    />
                  ))}
                </TrackList>
              ) : (
                <EmptyState
                  icon={ListMusic}
                  as="h3"
                  title={t.home.noPopular}
                  description={t.home.noPopularDescription}
                />
              )}
            </Section>

            <Section
              id="recently-played"
              title={t.home.recentlyPlayed}
              action={
                data.recentlyPlayed.length > 0 ? (
                  <Link
                    href="/history"
                    className="text-muted-foreground hover:text-foreground rounded-sm text-sm font-medium"
                  >
                    {t.common.showAll}
                    <span className="sr-only"> {t.home.historySr}</span>
                  </Link>
                ) : null
              }
            >
              {data.recentlyPlayed.length > 0 ? (
                <TrackList label={t.home.recentlyPlayed}>
                  {data.recentlyPlayed.map((track, index) => (
                    <TrackRow
                      key={track.id}
                      track={track}
                      position={index + 1}
                      showCover
                      showAlbum
                      onPlay={() => playQueue(data.recentlyPlayed, index, HOME)}
                      liked={liked?.has(track.id)}
                    />
                  ))}
                </TrackList>
              ) : (
                <EmptyState
                  icon={History}
                  as="h3"
                  title={t.home.noHistory}
                  description={t.home.noHistoryDescription}
                />
              )}
            </Section>
          </>
        )}
      </div>
    </div>
  );
}

/** Up to three albums, in the order they were last played. */
function uniqueAlbums(albums: readonly HeroPick[]): HeroPick[] {
  const seen = new Set<string>();
  const picks: HeroPick[] = [];
  for (const { id, title, cover } of albums) {
    if (!seen.has(id)) {
      seen.add(id);
      picks.push({ id, title, cover });
    }
    if (picks.length === 3) {
      break;
    }
  }
  return picks;
}
