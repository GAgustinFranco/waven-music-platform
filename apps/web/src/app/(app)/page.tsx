import { pageTitle } from '@/lib/i18n/server';
import { HomeView } from '@/features/catalog/home-view';

export const generateMetadata = pageTitle('home');

export default function HomePage() {
  return <HomeView />;
}
