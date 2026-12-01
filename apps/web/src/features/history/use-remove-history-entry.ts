'use client';

import { type InfiniteData, useMutation, useQueryClient } from '@tanstack/react-query';
import { catalogKeys } from '@/lib/api/catalog';
import { api } from '@/lib/api/client';
import { type HistoryPage, historyKeys, withoutEntry } from '@/lib/api/history';
import { toApiError } from '@/lib/api/queries';

type HistoryData = InfiniteData<HistoryPage, string | null>;

/**
 * Removes one play from the history: the row leaves the list at once and comes
 * back if the API refuses. Home's "Recently played" is refetched afterwards.
 */
export function useRemoveHistoryEntry() {
  const queryClient = useQueryClient();
  const key = historyKeys.list();
  return useMutation({
    mutationFn: async (entryId: string) => {
      const { error, response } = await api.DELETE('/me/history/{id}', {
        params: { path: { id: entryId } },
      });
      if (!response.ok) {
        throw toApiError(error, response);
      }
    },
    onMutate: async (entryId) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<HistoryData>(key);
      if (previous) {
        queryClient.setQueryData<HistoryData>(key, withoutEntry(previous, entryId));
      }
      return { previous };
    },
    onError: (_error, _entryId, context) => {
      if (context?.previous) {
        queryClient.setQueryData(key, context.previous);
      }
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: catalogKeys.home() });
    },
  });
}
