'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api/client';
import {
  applySaved,
  type ExplorePlaylist,
  type ExplorePlaylistDetail,
  exploreKeys,
  type SavedPlaylists,
} from '@/lib/api/explore';
import { libraryKeys } from '@/lib/api/library';
import { toApiError } from '@/lib/api/queries';
import { broadcastLibraryChange } from '@/features/library/library-sync';

/** Optimistic "Add to your library": the sidebar and the page's button update at once. */
export function useToggleSavedPlaylist() {
  const queryClient = useQueryClient();
  const savedKey = libraryKeys.savedPlaylists();
  return useMutation({
    mutationFn: async ({ playlist, saved }: { playlist: ExplorePlaylist; saved: boolean }) => {
      const params = { params: { path: { slug: playlist.slug } } };
      const { error, response } = saved
        ? await api.PUT('/me/saved-playlists/{slug}', params)
        : await api.DELETE('/me/saved-playlists/{slug}', params);
      if (!response.ok) {
        throw toApiError(error, response);
      }
    },
    onMutate: async ({ playlist, saved }) => {
      const detailKey = exploreKeys.playlist(playlist.slug);
      await Promise.all([
        queryClient.cancelQueries({ queryKey: savedKey }),
        queryClient.cancelQueries({ queryKey: detailKey }),
      ]);
      const list = queryClient.getQueryData<SavedPlaylists>(savedKey);
      const detail = queryClient.getQueryData<ExplorePlaylistDetail>(detailKey);
      if (list) {
        queryClient.setQueryData(savedKey, applySaved(list, playlist, saved));
      }
      if (detail) {
        queryClient.setQueryData(detailKey, { ...detail, saved });
      }
      return { list, detail };
    },
    onError: (_error, { playlist }, context) => {
      if (context?.list) {
        queryClient.setQueryData(savedKey, context.list);
      }
      if (context?.detail) {
        queryClient.setQueryData(exploreKeys.playlist(playlist.slug), context.detail);
      }
    },
    onSettled: (_data, _error, { playlist }) => {
      void queryClient.invalidateQueries({ queryKey: savedKey });
      void queryClient.invalidateQueries({ queryKey: exploreKeys.playlist(playlist.slug) });
      broadcastLibraryChange(savedKey);
    },
  });
}
