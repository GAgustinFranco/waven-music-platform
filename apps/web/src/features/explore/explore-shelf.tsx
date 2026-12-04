'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { MediaCarousel, MediaCarouselSkeleton } from '@/components/catalog/media-carousel';
import { Section } from '@/components/catalog/section';
import { useSessionReady } from '@/features/auth/use-session-ready';
import { explorePicks, exploreQuery } from '@/lib/api/explore';
import { useT } from '@/lib/i18n/i18n-provider';
import { ExploreCard } from './explore-view';

/** Home's way into Explore: a few curated playlists and a link to all of them. Hidden if none. */
export function ExploreShelf() {
  const t = useT();
  const ready = useSessionReady();
  const { data, isPending, isError } = useQuery({ ...exploreQuery(), enabled: ready });
  const picks = data ? explorePicks(data) : [];

  if (isError || (!isPending && picks.length === 0)) {
    return null;
  }

  return (
    <Section
      id="explore"
      title={t.explore.homeTitle}
      action={
        <Link
          href="/explore"
          className="text-muted-foreground hover:text-foreground rounded-sm text-sm font-medium"
        >
          {t.common.showAll}
          <span className="sr-only"> {t.explore.homeSr}</span>
        </Link>
      }
    >
      {isPending ? (
        <MediaCarouselSkeleton />
      ) : (
        <MediaCarousel label={t.explore.homeTitle}>
          {picks.map((playlist) => (
            <li key={playlist.slug}>
              <ExploreCard playlist={playlist} />
            </li>
          ))}
        </MediaCarousel>
      )}
    </Section>
  );
}
