import type { Metadata } from 'next';
import { UsersView } from '@/features/admin/users-view';
import { getT } from '@/lib/i18n/server';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).admin.nav.users };
}

export default function AdminUsersPage() {
  return <UsersView />;
}
