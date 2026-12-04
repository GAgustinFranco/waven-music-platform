import { Compass, Gem, House, Library, Search, type LucideIcon } from 'lucide-react';
import type { Dictionary } from '@/lib/i18n/dictionaries';

export interface NavItem {
  href: '/' | '/search' | '/explore' | '/library' | '/premium';
  label: keyof Dictionary['nav'];
  icon: LucideIcon;
}

/** Primary navigation, shared by the sidebar and the mobile bottom navigation. */
export const NAV_ITEMS: readonly NavItem[] = [
  { href: '/', label: 'home', icon: House },
  { href: '/search', label: 'search', icon: Search },
  { href: '/explore', label: 'explore', icon: Compass },
  { href: '/library', label: 'library', icon: Library },
  { href: '/premium', label: 'premium', icon: Gem },
];

/** Playlists, Liked Songs and the listening history belong to the library. */
const LIBRARY_PAGES = ['/playlists/', '/favorites', '/history'];

export const isActive = (pathname: string, href: NavItem['href']) =>
  href === '/'
    ? pathname === '/'
    : pathname === href ||
      pathname.startsWith(`${href}/`) ||
      (href === '/library' && LIBRARY_PAGES.some((page) => pathname.startsWith(page)));
