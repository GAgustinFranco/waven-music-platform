import { describe, expect, it } from 'vitest';
import { en } from '@/lib/i18n/messages/en';
import { es } from '@/lib/i18n/messages/es';
import { editorialCopy } from '@/features/explore/editorial-copy';
import {
  applySaved,
  type Explore,
  type ExplorePlaylist,
  explorePicks,
  type SavedPlaylists,
} from './explore';

const playlist = (slug: ExplorePlaylist['slug'], category: ExplorePlaylist['category']) => ({
  slug,
  category,
  trackCount: 10,
  covers: [],
});

describe('applySaved', () => {
  const list: SavedPlaylists = {
    items: [{ ...playlist('pop', 'genre'), savedAt: '2026-12-01T00:00:00.000Z' }],
  };

  it('puts a newly saved playlist first', () => {
    const now = new Date('2026-12-04T10:00:00.000Z');
    const next = applySaved(list, { ...playlist('rainy-day', 'mood'), trackCount: 3 }, true, now);
    expect(next.items.map((item) => item.slug)).toEqual(['rainy-day', 'pop']);
    expect(next.items[0]).toEqual({
      slug: 'rainy-day',
      category: 'mood',
      trackCount: 3,
      covers: [],
      savedAt: '2026-12-04T10:00:00.000Z',
    });
  });

  it('does not duplicate a playlist saved twice', () => {
    const next = applySaved(list, playlist('pop', 'genre'), true);
    expect(next.items.map((item) => item.slug)).toEqual(['pop']);
  });

  it('removes an unsaved playlist and leaves the input untouched', () => {
    expect(applySaved(list, playlist('pop', 'genre'), false).items).toEqual([]);
    expect(list.items).toHaveLength(1);
  });
});

describe('explorePicks', () => {
  const explore: Explore = {
    categories: [
      { id: 'genre', playlists: [playlist('pop', 'genre'), playlist('electronic', 'genre')] },
      { id: 'mood', playlists: [playlist('rainy-day', 'mood')] },
      { id: 'discover', playlists: [playlist('hidden-gems', 'discover')] },
    ],
  };

  it('takes one playlist per category first, then the rest', () => {
    expect(explorePicks(explore).map((item) => item.slug)).toEqual([
      'pop',
      'rainy-day',
      'hidden-gems',
      'electronic',
    ]);
  });

  it('respects the count', () => {
    expect(explorePicks(explore, 2)).toHaveLength(2);
    expect(explorePicks({ categories: [] })).toEqual([]);
  });
});

describe('editorialCopy', () => {
  it('translates the requested moods', () => {
    expect(editorialCopy('rainy-day', en).name).toBe('Rainy Day');
    expect(editorialCopy('study-afternoon', es).name).toBe('Tarde de estudio');
  });

  it('has a name and a description for every playlist in both languages', () => {
    for (const dictionary of [en, es]) {
      for (const copy of Object.values(dictionary.explore.playlists)) {
        expect(copy.name.length).toBeGreaterThan(0);
        expect(copy.description.length).toBeGreaterThan(0);
      }
    }
  });
});
