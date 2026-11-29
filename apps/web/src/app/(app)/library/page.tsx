import { pageTitle } from '@/lib/i18n/server';
import { LibraryView } from '@/features/library/library-view';

export const generateMetadata = pageTitle('library');

export default function LibraryPage() {
  return <LibraryView />;
}
