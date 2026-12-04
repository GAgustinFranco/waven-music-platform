import {
  EDITORIAL_PLAYLISTS,
  EDITORIAL_SLUGS,
  type EditorialPlaylist,
  type ExploreCandidate,
  findEditorialPlaylist,
  matches,
  MAX_PLAYLIST_TRACKS,
  mosaicKeys,
  resolvePlaylist,
  stableHash,
} from './editorial-playlists.js';

function track(overrides: Partial<ExploreCandidate> = {}): ExploreCandidate {
  return {
    id: 'track',
    genres: [],
    tags: [],
    speed: null,
    instrumental: null,
    year: null,
    playCount: 0,
    addedAt: 0,
    coverKey: null,
    ...overrides,
  };
}

describe('EDITORIAL_PLAYLISTS', () => {
  it('has unique, URL-safe slugs', () => {
    expect(new Set(EDITORIAL_SLUGS).size).toBe(EDITORIAL_SLUGS.length);
    for (const slug of EDITORIAL_SLUGS) {
      expect(slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
      expect(slug.length).toBeLessThanOrEqual(60);
    }
  });

  it('includes the requested moods', () => {
    expect(findEditorialPlaylist('rainy-day')?.category).toBe('mood');
    expect(findEditorialPlaylist('study-afternoon')?.category).toBe('mood');
    expect(findEditorialPlaylist('nope')).toBeUndefined();
  });

  it('uses normalized tags only', () => {
    for (const playlist of EDITORIAL_PLAYLISTS as readonly EditorialPlaylist[]) {
      for (const matcher of playlist.match) {
        for (const tag of [...(matcher.genres ?? []), ...(matcher.tags ?? [])]) {
          expect(tag).toMatch(/^[a-z0-9]+$/);
        }
      }
    }
  });
});

describe('matches', () => {
  it('needs one of the genres', () => {
    expect(matches({ genres: ['rock'] }, track({ genres: ['rock', 'pop'] }))).toBe(true);
    expect(matches({ genres: ['rock'] }, track({ tags: ['rock'] }))).toBe(false);
  });

  it('looks for tags among tags and genres', () => {
    expect(matches({ tags: ['chillout'] }, track({ genres: ['chillout'] }))).toBe(true);
    expect(matches({ tags: ['happy'] }, track({ tags: ['happy'] }))).toBe(true);
    expect(matches({ tags: ['happy'] }, track())).toBe(false);
  });

  it('requires every condition', () => {
    const matcher = { instrumental: true, speeds: ['low'] } as const;
    expect(matches(matcher, track({ instrumental: true, speed: 'low' }))).toBe(true);
    expect(matches(matcher, track({ instrumental: true, speed: 'high' }))).toBe(false);
    expect(matches(matcher, track({ instrumental: null, speed: 'low' }))).toBe(false);
  });

  it('includes both ends of a year range and skips unknown years', () => {
    const matcher = { years: [2010, 2013] } as const;
    expect(matches(matcher, track({ year: 2010 }))).toBe(true);
    expect(matches(matcher, track({ year: 2013 }))).toBe(true);
    expect(matches(matcher, track({ year: 2014 }))).toBe(false);
    expect(matches(matcher, track({ year: null }))).toBe(false);
  });
});

describe('stableHash', () => {
  it('is deterministic and spreads values', () => {
    expect(stableHash('a:1')).toBe(stableHash('a:1'));
    expect(stableHash('a:1')).not.toBe(stableHash('a:2'));
  });
});

describe('resolvePlaylist', () => {
  const catalog = [
    track({ id: 'a', genres: ['rock'], playCount: 5, addedAt: 1 }),
    track({ id: 'b', genres: ['pop'], playCount: 9, addedAt: 3 }),
    track({ id: 'c', genres: ['rock'], playCount: 1, addedAt: 2 }),
  ];

  it('keeps matching tracks, most played first', () => {
    const playlist: EditorialPlaylist = {
      slug: 'x',
      category: 'genre',
      match: [{ genres: ['rock'] }],
      order: 'popular',
    };
    expect(resolvePlaylist(playlist, catalog).map((item) => item.id)).toEqual(['a', 'c']);
  });

  it('takes the whole catalog without matchers', () => {
    const newest: EditorialPlaylist = {
      slug: 'n',
      category: 'discover',
      match: [],
      order: 'newest',
    };
    expect(resolvePlaylist(newest, catalog).map((item) => item.id)).toEqual(['b', 'c', 'a']);
    const gems: EditorialPlaylist = { ...newest, order: 'leastPlayed' };
    expect(resolvePlaylist(gems, catalog).map((item) => item.id)).toEqual(['c', 'a', 'b']);
  });

  it('mixes in a stable order that depends on the playlist', () => {
    const mixed: EditorialPlaylist = { slug: 'm', category: 'mood', match: [], order: 'mixed' };
    const first = resolvePlaylist(mixed, catalog).map((item) => item.id);
    expect(resolvePlaylist(mixed, [...catalog].reverse()).map((item) => item.id)).toEqual(first);
  });

  it('caps the length and leaves the input untouched', () => {
    const many = Array.from({ length: 80 }, (_, index) => track({ id: `t${index}` }));
    const all: EditorialPlaylist = { slug: 'a', category: 'discover', match: [], order: 'mixed' };
    expect(resolvePlaylist(all, many)).toHaveLength(MAX_PLAYLIST_TRACKS);
    expect(many[0]?.id).toBe('t0');
  });
});

describe('mosaicKeys', () => {
  it('takes up to 4 distinct covers in order', () => {
    const tracks = ['x', null, 'x', 'y', 'z', 'w', 'v'].map((coverKey) => track({ coverKey }));
    expect(mosaicKeys(tracks)).toEqual(['x', 'y', 'z', 'w']);
  });
});
