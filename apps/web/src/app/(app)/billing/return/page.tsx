import { pageTitle } from '@/lib/i18n/server';
import { BillingReturnView } from '@/features/billing/billing-return-view';

export const generateMetadata = pageTitle('payment');

export default function BillingReturnPage() {
  return <BillingReturnView />;
}
