import { pageTitle } from '@/lib/i18n/server';
import { FavoritesView } from '@/features/library/favorites-view';

export const generateMetadata = pageTitle('favorites');

export default function FavoritesPage() {
  return <FavoritesView />;
}
