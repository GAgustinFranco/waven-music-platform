'use client';

import { useQuery } from '@tanstack/react-query';
import { Compass } from 'lucide-react';
import { MEDIA_CARD_SIZES, MediaCard } from '@/components/catalog/media-card';
import { MediaCarousel, MediaCarouselSkeleton } from '@/components/catalog/media-carousel';
import { Section } from '@/components/catalog/section';
import { EmptyState, ErrorState, LoadingStatus } from '@/components/catalog/states';
import { PlaylistCover } from '@/components/library/playlist-cover';
import { Skeleton } from '@/components/ui/skeleton';
import { useSessionReady } from '@/features/auth/use-session-ready';
import { type ExplorePlaylist, exploreQuery } from '@/lib/api/explore';
import { useT } from '@/lib/i18n/i18n-provider';
import { editorialCopy } from './editorial-copy';

/** Explore: one carousel of curated playlists per category. */
export function ExploreView() {
  const t = useT();
  const ready = useSessionReady();
  const { data, isPending, isError, refetch, isRefetching } = useQuery({
    ...exploreQuery(),
    enabled: ready,
  });

  return (
    <div className="px-gutter lg:px-gutter-lg flex flex-col gap-10 pt-20">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight">{t.explore.title}</h1>
        <p className="text-muted-foreground max-w-2xl">{t.explore.subtitle}</p>
      </header>

      {isPending ? (
        <>
          <LoadingStatus label={t.explore.loading} />
          {[0, 1, 2].map((index) => (
            <div key={index} aria-hidden="true" className="flex flex-col gap-3">
              <Skeleton className="h-7 w-48" />
              <MediaCarouselSkeleton />
            </div>
          ))}
        </>
      ) : isError ? (
        <ErrorState onRetry={() => void refetch()} retrying={isRefetching} />
      ) : data.categories.length === 0 ? (
        <EmptyState
          icon={Compass}
          title={t.explore.empty}
          description={t.explore.emptyDescription}
        />
      ) : (
        data.categories.map((category) => (
          <Section
            key={category.id}
            id={`explore-${category.id}`}
            title={t.explore.categories[category.id]}
          >
            <MediaCarousel label={t.explore.categories[category.id]}>
              {category.playlists.map((playlist) => (
                <li key={playlist.slug}>
                  <ExploreCard playlist={playlist} />
                </li>
              ))}
            </MediaCarousel>
          </Section>
        ))
      )}
    </div>
  );
}

export function ExploreCard({ playlist }: { playlist: ExplorePlaylist }) {
  const t = useT();
  const copy = editorialCopy(playlist.slug, t);
  return (
    <MediaCard
      href={`/explore/${playlist.slug}`}
      title={copy.name}
      subtitle={copy.description}
      image={null}
      cover={
        <PlaylistCover
          covers={playlist.covers}
          sizes={MEDIA_CARD_SIZES}
          className="w-full shadow-md"
        />
      }
    />
  );
}
