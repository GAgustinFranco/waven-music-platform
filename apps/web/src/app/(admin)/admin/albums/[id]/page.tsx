import type { Metadata } from 'next';
import { Suspense } from 'react';
import { LoadingStatus } from '@/components/catalog/states';
import { AlbumEditor } from '@/features/admin/album-editor';
import { getT } from '@/lib/i18n/server';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).titles.album };
}

// The id is only known at request time, so the editor reads it under Suspense.
export default async function AdminAlbumPage() {
  const t = await getT();
  return (
    <Suspense fallback={<LoadingStatus label={t.catalog.loadingAlbum} />}>
      <AlbumEditor />
    </Suspense>
  );
}
