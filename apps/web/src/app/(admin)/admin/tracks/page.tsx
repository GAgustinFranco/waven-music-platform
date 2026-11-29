import type { Metadata } from 'next';
import { TracksView } from '@/features/admin/tracks-view';
import { getT } from '@/lib/i18n/server';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).admin.nav.tracks };
}

export default function AdminTracksPage() {
  return <TracksView />;
}
