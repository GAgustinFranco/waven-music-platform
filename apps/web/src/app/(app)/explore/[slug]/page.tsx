import { pageTitle } from '@/lib/i18n/server';
import { Suspense } from 'react';
import { DominantHeaderSkeleton } from '@/components/catalog/dominant-header';
import { EditorialPlaylistView } from '@/features/explore/editorial-playlist-view';

export const generateMetadata = pageTitle('explore');

// The slug is only known at request time, so the view reads it under Suspense.
export default function EditorialPlaylistPage() {
  return (
    <Suspense fallback={<DominantHeaderSkeleton />}>
      <EditorialPlaylistView />
    </Suspense>
  );
}
