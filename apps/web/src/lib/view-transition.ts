import { useSyncExternalStore } from 'react';

/**
 * Shared-element names for the cover morph (a card's cover → the page header's cover).
 * Navigations run inside React transitions, so the `<ViewTransition>` around the page
 * content starts a browser view transition; any element carrying a `view-transition-name`
 * is then captured and paired by name.
 */

const COVER_ROUTE = /^\/(albums|artists|playlists)\/([0-9a-f-]{36})$/i;
const KIND_BY_SEGMENT = { albums: 'album', artists: 'artist', playlists: 'playlist' } as const;

export type CoverKind = (typeof KIND_BY_SEGMENT)[keyof typeof KIND_BY_SEGMENT];

/** The name shared by an album, artist or playlist cover and its page header. */
export function coverTransitionName(kind: CoverKind, id: string): string {
  return `cover-${kind}-${id.toLowerCase()}`;
}

/** The cover name for a card's link, or null when the target page has no header cover. */
export function coverTransitionNameForHref(href: string): string | null {
  const match = COVER_ROUTE.exec(href);
  if (!match) {
    return null;
  }
  const segment = match[1]?.toLowerCase() as keyof typeof KIND_BY_SEGMENT;
  return coverTransitionName(KIND_BY_SEGMENT[segment], match[2] ?? '');
}

/*
 * Only the last clicked card carries its name: the same album can show up in two shelves,
 * and two visible elements with one name abort the transition. That card stays mounted
 * (Next keeps visited pages hidden), so going back morphs the header into it again.
 */
let activeCard: string | null = null;
const listeners = new Set<() => void>();

export function activateCoverCard(key: string): void {
  if (activeCard === key) {
    return;
  }
  activeCard = key;
  for (const listener of listeners) {
    listener();
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useIsActiveCoverCard(key: string): boolean {
  return useSyncExternalStore(
    subscribe,
    () => activeCard === key,
    () => false,
  );
}
