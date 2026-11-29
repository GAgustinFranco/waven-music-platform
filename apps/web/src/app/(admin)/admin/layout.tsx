import { ArrowLeft, AudioLines } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { UserMenu } from '@/components/layout/user-menu';
import { AdminGate } from '@/features/admin/admin-gate';
import { AdminNav } from '@/features/admin/admin-nav';
import { SkipLink } from '@/components/layout/skip-link';
import { getT } from '@/lib/i18n/server';

export async function generateMetadata(): Promise<Metadata> {
  const { admin } = await getT();
  return { title: { default: admin.title, template: `%s · ${admin.title} · Waven` } };
}

/** Admin shell: no player, a section nav and the content. Access is checked by `AdminGate`. */
export default async function AdminLayout({ children }: LayoutProps<'/admin'>) {
  const t = await getT();
  return (
    <div className="flex min-h-dvh flex-col">
      <SkipLink />
      <header className="bg-scrim border-border px-gutter lg:px-gutter-lg sticky top-0 z-40 flex h-16 shrink-0 items-center justify-between gap-4 border-b backdrop-blur-md">
        <div className="flex items-center gap-4">
          <Link
            href="/admin"
            className="flex items-center gap-2 rounded-md text-lg font-semibold tracking-tight"
          >
            <AudioLines aria-hidden="true" className="text-brand size-6" />
            Waven <span className="text-muted-foreground font-normal">{t.admin.title}</span>
          </Link>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/"
            className="text-muted-foreground hover:text-foreground flex items-center gap-1.5 rounded-md px-2 py-1 text-sm font-medium"
          >
            <ArrowLeft aria-hidden="true" className="size-4" />
            {t.admin.backToApp}
          </Link>
          <UserMenu />
        </div>
      </header>
      <main id="main" tabIndex={-1} className="px-gutter lg:px-gutter-lg flex-1 py-6 outline-none">
        {/* Nothing admin-only renders until the role is confirmed. */}
        <AdminGate>
          <div className="flex flex-col gap-6 md:flex-row">
            <aside aria-label={t.admin.sections} className="md:w-52 md:shrink-0">
              <AdminNav />
            </aside>
            <div className="min-w-0 flex-1">{children}</div>
          </div>
        </AdminGate>
      </main>
    </div>
  );
}
