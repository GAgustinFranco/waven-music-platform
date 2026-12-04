import { queryOptions } from '@tanstack/react-query';
import { api } from './client';
import { libraryKeys } from './library';
import { toApiError } from './queries';
import type { components } from './schema';

type Schemas = components['schemas'];
export type EditorialSlug = Schemas['EditorialSlug'];
export type ExploreCategory = Schemas['ExploreCategory'];
export type Explore = Schemas['ExploreDto'];
export type ExplorePlaylist = Schemas['ExplorePlaylistDto'];
export type ExplorePlaylistDetail = Schemas['ExplorePlaylistDetailDto'];
export type SavedPlaylist = Schemas['SavedPlaylistDto'];
export type SavedPlaylists = Schemas['SavedPlaylistsDto'];

/** Query key factories for Explore; the saved list lives under the library keys. */
export const exploreKeys = {
  all: ['explore'] as const,
  overview: () => [...exploreKeys.all, 'overview'] as const,
  playlist: (slug: string) => [...exploreKeys.all, 'playlist', slug] as const,
};

/** The curated playlists change only when the catalog does, so they stay fresh for a while. */
const EXPLORE_STALE_MS = 5 * 60_000;

export const exploreQuery = () =>
  queryOptions({
    queryKey: exploreKeys.overview(),
    queryFn: async (): Promise<Explore> => {
      const { data, error, response } = await api.GET('/browse/explore');
      if (!data) {
        throw toApiError(error, response);
      }
      return data;
    },
    staleTime: EXPLORE_STALE_MS,
  });

export const explorePlaylistQuery = (slug: string) =>
  queryOptions({
    queryKey: exploreKeys.playlist(slug),
    queryFn: async (): Promise<ExplorePlaylistDetail> => {
      const { data, error, response } = await api.GET('/browse/explore/{slug}', {
        params: { path: { slug } },
      });
      if (!data) {
        throw toApiError(error, response);
      }
      return data;
    },
  });

export const savedPlaylistsQuery = () =>
  queryOptions({
    queryKey: libraryKeys.savedPlaylists(),
    queryFn: async (): Promise<SavedPlaylists> => {
      const { data, error, response } = await api.GET('/me/saved-playlists');
      if (!data) {
        throw toApiError(error, response);
      }
      return data;
    },
  });

/** Optimistic save/unsave: the playlist moves to the top of the saved list, or leaves it. */
export function applySaved(
  list: SavedPlaylists,
  playlist: ExplorePlaylist,
  saved: boolean,
  now: Date = new Date(),
): SavedPlaylists {
  const others = list.items.filter((item) => item.slug !== playlist.slug);
  if (!saved) {
    return { items: others };
  }
  const { slug, category, trackCount, covers } = playlist;
  return { items: [{ slug, category, trackCount, covers, savedAt: now.toISOString() }, ...others] };
}

/** One card per category, for Home: the first playlist of each, in category order. */
export function explorePicks(explore: Explore, count = 6): ExplorePlaylist[] {
  const firsts = explore.categories.flatMap((category) => category.playlists.slice(0, 1));
  const rest = explore.categories.flatMap((category) => category.playlists.slice(1));
  return [...firsts, ...rest].slice(0, count);
}
