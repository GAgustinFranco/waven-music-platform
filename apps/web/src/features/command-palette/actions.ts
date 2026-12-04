import {
  Compass,
  Gem,
  Heart,
  History,
  House,
  Library,
  ListMusic,
  Search,
  ShieldCheck,
  UserRound,
  type LucideIcon,
} from 'lucide-react';

export type PaletteActionId =
  | 'home'
  | 'search'
  | 'explore'
  | 'library'
  | 'favorites'
  | 'history'
  | 'queue'
  | 'profile'
  | 'premium'
  | 'admin';

export interface PaletteAction {
  id: PaletteActionId;
  /** English; the palette shows the translated label and still matches this one. */
  label: string;
  href: string;
  icon: LucideIcon;
  /** Extra words the action also answers to. */
  keywords: readonly string[];
  adminOnly?: boolean;
}

/** Quick navigation offered by the command palette. */
export const PALETTE_ACTIONS: readonly PaletteAction[] = [
  { id: 'home', label: 'Home', href: '/', icon: House, keywords: ['start', 'browse'] },
  { id: 'search', label: 'Search', href: '/search', icon: Search, keywords: ['find'] },
  {
    id: 'explore',
    label: 'Explore',
    href: '/explore',
    icon: Compass,
    keywords: ['browse', 'genres', 'moods', 'discover'],
  },
  {
    id: 'library',
    label: 'Your Library',
    href: '/library',
    icon: Library,
    keywords: ['playlists'],
  },
  {
    id: 'favorites',
    label: 'Liked Songs',
    href: '/favorites',
    icon: Heart,
    keywords: ['favorites', 'likes'],
  },
  {
    id: 'history',
    label: 'Listening history',
    href: '/history',
    icon: History,
    keywords: ['recent', 'played'],
  },
  { id: 'queue', label: 'Queue', href: '/queue', icon: ListMusic, keywords: ['up next'] },
  {
    id: 'profile',
    label: 'Profile and plan',
    href: '/profile',
    icon: UserRound,
    keywords: ['account', 'settings', 'appearance', 'theme'],
  },
  {
    id: 'premium',
    label: 'Premium',
    href: '/premium',
    icon: Gem,
    keywords: ['upgrade', 'subscription', 'billing'],
  },
  {
    id: 'admin',
    label: 'Admin panel',
    href: '/admin',
    icon: ShieldCheck,
    keywords: ['dashboard', 'catalog'],
    adminOnly: true,
  },
];

/** Lowercase and without accents, so "musica" finds "Música". */
const fold = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();

/** The actions to show for a query: all of them when it is empty, else word-prefix matches. */
export function filterActions(
  actions: readonly PaletteAction[],
  query: string,
  isAdmin: boolean,
): PaletteAction[] {
  const visible = actions.filter((action) => isAdmin || !action.adminOnly);
  const q = fold(query);
  if (q === '') {
    return visible;
  }
  return visible.filter((action) =>
    [action.label, ...action.keywords].some((text) => {
      const words = fold(text).split(/\s+/);
      // "liked so" matches from the first word on, "songs" matches a single word.
      return words.some((_, index) => words.slice(index).join(' ').startsWith(q));
    }),
  );
}

interface KeyLike {
  key: string;
  ctrlKey: boolean;
  metaKey: boolean;
  altKey: boolean;
  shiftKey: boolean;
  defaultPrevented: boolean;
}

/**
 * Ctrl+K / ⌘K toggles the palette from anywhere, text fields included; "/"
 * opens it only when no text field has the focus.
 */
export function isPaletteShortcut(event: KeyLike, inTextField: boolean): boolean {
  if (event.defaultPrevented || event.altKey) {
    return false;
  }
  if (event.key.toLowerCase() === 'k' && (event.ctrlKey || event.metaKey) && !event.shiftKey) {
    return true;
  }
  return event.key === '/' && !inTextField && !event.ctrlKey && !event.metaKey;
}
