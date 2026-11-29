'use client';

import { AudioLines } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Suspense } from 'react';
import { cn } from 'cn';
import { SidebarLibrary } from '@/features/library/sidebar-library';
import { useT } from '@/lib/i18n/i18n-provider';
import { isActive, NAV_ITEMS } from './nav-items';

/**
 * Desktop (≥ 1024 px): 280 px with labels. Tablet (768–1023 px): collapsed to
 * icons, with the label kept as the accessible name and a tooltip.
 */
export function Sidebar() {
  const t = useT();
  return (
    <aside
      className="bg-surface hidden min-h-0 flex-col gap-6 p-3 md:flex lg:p-4"
      aria-label={t.nav.sidebar}
    >
      <Link
        href="/"
        className="flex items-center gap-2 rounded-md px-2 py-1 text-xl font-semibold tracking-tight max-lg:justify-center"
      >
        <AudioLines aria-hidden="true" className="text-brand size-7 shrink-0" />
        <span className="max-lg:sr-only">Waven</span>
      </Link>

      {/* The path is request-time data: prerender the links, mark the active one after. */}
      <Suspense fallback={<SidebarNav pathname={null} />}>
        <ActiveSidebarNav />
      </Suspense>
      <Suspense fallback={<SidebarLibrary pathname={null} />}>
        <ActiveSidebarLibrary />
      </Suspense>
    </aside>
  );
}

function ActiveSidebarNav() {
  return <SidebarNav pathname={usePathname()} />;
}

function ActiveSidebarLibrary() {
  return <SidebarLibrary pathname={usePathname()} />;
}

function SidebarNav({ pathname }: { pathname: string | null }) {
  const t = useT();
  return (
    <nav aria-label={t.nav.main}>
      <ul className="flex flex-col gap-1">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const active = pathname !== null && isActive(pathname, href);
          return (
            <li key={href}>
              <Link
                href={href}
                title={t.nav[label]}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'ease-standard flex items-center gap-4 rounded-md px-3 py-2.5 text-base font-medium transition-colors duration-150 max-lg:justify-center',
                  active
                    ? 'bg-surface-2 text-foreground'
                    : 'text-muted-foreground hover:bg-surface-2 hover:text-foreground',
                  'group',
                )}
              >
                <Icon
                  aria-hidden="true"
                  className={cn(
                    'size-6 shrink-0 transition-colors duration-150',
                    active ? 'text-brand' : 'group-hover:text-brand',
                  )}
                />
                <span className="max-lg:sr-only">{t.nav[label]}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
