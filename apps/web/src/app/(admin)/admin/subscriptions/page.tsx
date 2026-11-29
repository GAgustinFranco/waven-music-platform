import type { Metadata } from 'next';
import { SubscriptionsView } from '@/features/admin/users-view';
import { getT } from '@/lib/i18n/server';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).admin.nav.subscriptions };
}

export default function AdminSubscriptionsPage() {
  return <SubscriptionsView />;
}
