import type { Metadata } from 'next';
import { AlbumsView } from '@/features/admin/albums-view';
import { getT } from '@/lib/i18n/server';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).admin.nav.albums };
}

export default function AdminAlbumsPage() {
  return <AlbumsView />;
}
