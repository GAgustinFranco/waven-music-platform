import type { EditorialSlug } from '@/lib/api/explore';
import type { Dictionary } from '@/lib/i18n/dictionaries';

/**
 * The translated name and description of an Explore playlist. The API sends
 * only the slug; indexing by `EditorialSlug` makes typecheck fail when a new
 * playlist has no copy yet.
 */
export function editorialCopy(
  slug: EditorialSlug,
  t: Dictionary,
): { name: string; description: string } {
  return t.explore.playlists[slug];
}
