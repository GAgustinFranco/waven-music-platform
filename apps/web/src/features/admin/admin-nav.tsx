'use client';

import {
  ChartColumn,
  CreditCard,
  Disc3,
  ListMusic,
  type LucideIcon,
  MicVocal,
  Users,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Suspense } from 'react';
import { cn } from 'cn';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { useT } from '@/lib/i18n/i18n-provider';

type AdminSection = keyof Dictionary['admin']['nav'];

type AdminHref =
  | '/admin'
  | '/admin/users'
  | '/admin/subscriptions'
  | '/admin/artists'
  | '/admin/albums'
  | '/admin/tracks';

const ITEMS: readonly { href: AdminHref; label: AdminSection; icon: LucideIcon }[] = [
  { href: '/admin', label: 'dashboard', icon: ChartColumn },
  { href: '/admin/users', label: 'users', icon: Users },
  { href: '/admin/subscriptions', label: 'subscriptions', icon: CreditCard },
  { href: '/admin/artists', label: 'artists', icon: MicVocal },
  { href: '/admin/albums', label: 'albums', icon: Disc3 },
  { href: '/admin/tracks', label: 'tracks', icon: ListMusic },
];

export const isAdminActive = (pathname: string, href: AdminHref) =>
  href === '/admin' ? pathname === '/admin' : pathname === href || pathname.startsWith(`${href}/`);

/** Section navigation; the active item is marked once the path is known. */
export function AdminNav() {
  return (
    <Suspense fallback={<NavList pathname={null} />}>
      <ActiveNav />
    </Suspense>
  );
}

function ActiveNav() {
  return <NavList pathname={usePathname()} />;
}

function NavList({ pathname }: { pathname: string | null }) {
  const t = useT();
  return (
    <nav aria-label={t.admin.title}>
      <ul className="flex gap-1 overflow-x-auto md:flex-col">
        {ITEMS.map(({ href, label, icon: Icon }) => {
          const active = pathname !== null && isAdminActive(pathname, href);
          return (
            <li key={href} className="shrink-0">
              <Link
                href={href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'ease-standard flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors duration-150',
                  active
                    ? 'bg-surface-2 text-foreground'
                    : 'text-muted-foreground hover:bg-surface-2 hover:text-foreground',
                )}
              >
                <Icon
                  aria-hidden="true"
                  className={cn('size-4 shrink-0', active && 'text-brand')}
                />
                {t.admin.nav[label]}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
