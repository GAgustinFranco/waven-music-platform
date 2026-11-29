import type { Metadata } from 'next';
import { DashboardView } from '@/features/admin/dashboard-view';
import { getT } from '@/lib/i18n/server';

export async function generateMetadata(): Promise<Metadata> {
  return { title: { absolute: `${(await getT()).admin.title} · Waven` } };
}

export default function AdminDashboardPage() {
  return <DashboardView />;
}
