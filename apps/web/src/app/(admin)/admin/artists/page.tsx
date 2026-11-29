import type { Metadata } from 'next';
import { ArtistsView } from '@/features/admin/artists-view';
import { getT } from '@/lib/i18n/server';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).admin.nav.artists };
}

export default function AdminArtistsPage() {
  return <ArtistsView />;
}
