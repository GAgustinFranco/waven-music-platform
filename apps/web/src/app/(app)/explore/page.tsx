import { pageTitle } from '@/lib/i18n/server';
import { ExploreView } from '@/features/explore/explore-view';

export const generateMetadata = pageTitle('explore');

export default function ExplorePage() {
  return <ExploreView />;
}
