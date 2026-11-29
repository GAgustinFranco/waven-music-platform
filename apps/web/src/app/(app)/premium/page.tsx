import { pageTitle } from '@/lib/i18n/server';
import { PremiumView } from '@/features/billing/premium-view';

export const generateMetadata = pageTitle('premium');

export default function PremiumPage() {
  return <PremiumView />;
}
