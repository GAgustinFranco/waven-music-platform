import { type TrackSpeed } from '../catalog/music-info.js';

/**
 * Explore's curated playlists (SPEC Assumptions). They are rules over the
 * catalog, not stored rows: each one is resolved on read, so new tracks and
 * backfilled music info show up without any sync. The slug is the stable
 * identity (the web translates it, and saved playlists point to it), so never
 * rename one; retire it instead.
 */
export const EXPLORE_CATEGORIES = ['genre', 'mood', 'energy', 'era', 'discover'] as const;
export type ExploreCategory = (typeof EXPLORE_CATEGORIES)[number];

/** All the given conditions must hold. */
export interface Matcher {
  /** Any of these among the track's genres. */
  genres?: readonly string[];
  /** Any of these among the track's tags or genres. */
  tags?: readonly string[];
  speeds?: readonly TrackSpeed[];
  instrumental?: boolean;
  /** Album release year, both ends included. */
  years?: readonly [number, number];
}

export type PlaylistOrder = 'popular' | 'mixed' | 'leastPlayed' | 'newest';

export interface EditorialPlaylist {
  slug: string;
  category: ExploreCategory;
  /** A track joins when any matcher holds; an empty list takes the whole catalog. */
  match: readonly Matcher[];
  order: PlaylistOrder;
}

const genre = <S extends string>(
  slug: S,
  genres: readonly string[],
): EditorialPlaylist & { slug: S } => ({
  slug,
  category: 'genre',
  match: [{ genres }],
  order: 'popular',
});

const era = <S extends string>(
  slug: S,
  from: number,
  to: number,
): EditorialPlaylist & { slug: S } => ({
  slug,
  category: 'era',
  match: [{ years: [from, to] }],
  order: 'popular',
});

const PARTY_GENRES = [
  'electronic',
  'dance',
  'house',
  'techno',
  'edm',
  'drumnbass',
  'dubstep',
  'rock',
  'metal',
  'punk',
  'hiphop',
  'rap',
];

export const EDITORIAL_PLAYLISTS = [
  genre('electronic', [
    'electronic',
    'electro',
    'techno',
    'house',
    'trance',
    'dance',
    'edm',
    'dubstep',
    'drumnbass',
    'idm',
    'breakbeat',
    'synthwave',
  ]),
  genre('rock-indie', [
    'rock',
    'indie',
    'indierock',
    'alternative',
    'punk',
    'metal',
    'hardrock',
    'grunge',
    'postrock',
    'poprock',
  ]),
  genre('pop', ['pop', 'synthpop', 'indiepop', 'electropop', 'dancepop']),
  genre('hiphop-rnb', ['hiphop', 'rap', 'rnb', 'trap', 'urban']),
  genre('jazz-soul', ['jazz', 'soul', 'funk', 'blues', 'swing', 'bossanova']),
  genre('chill-ambient', [
    'ambient',
    'chillout',
    'chill',
    'lounge',
    'downtempo',
    'triphop',
    'newage',
    'relaxation',
  ]),
  genre('acoustic-folk', ['folk', 'acoustic', 'country', 'singersongwriter', 'celtic']),
  genre('classical-cinematic', [
    'classical',
    'soundtrack',
    'orchestral',
    'cinematic',
    'filmscore',
    'piano',
    'epic',
  ]),
  genre('world-latin', ['world', 'latin', 'reggae', 'ska', 'afrobeat', 'reggaeton', 'flamenco']),
  {
    slug: 'rainy-day',
    category: 'mood',
    match: [
      {
        tags: [
          'melancholic',
          'melancholy',
          'sad',
          'rain',
          'rainy',
          'nostalgic',
          'emotional',
          'dreamy',
          'calm',
        ],
      },
      { speeds: ['verylow', 'low'], genres: ['ambient', 'acoustic', 'piano', 'folk', 'newage'] },
    ],
    order: 'mixed',
  },
  {
    slug: 'study-afternoon',
    category: 'mood',
    match: [
      { instrumental: true, speeds: ['verylow', 'low', 'medium'] },
      { tags: ['study', 'focus', 'concentration'] },
    ],
    order: 'mixed',
  },
  {
    slug: 'feel-good',
    category: 'mood',
    match: [
      {
        tags: [
          'happy',
          'uplifting',
          'positive',
          'fun',
          'joyful',
          'cheerful',
          'optimistic',
          'summer',
          'sunny',
          'inspiring',
        ],
      },
    ],
    order: 'mixed',
  },
  {
    slug: 'late-night',
    category: 'mood',
    match: [
      {
        tags: [
          'night',
          'nocturnal',
          'dark',
          'deep',
          'smooth',
          'mellow',
          'sensual',
          'lounge',
          'chillout',
          'romantic',
          'sentimental',
        ],
      },
    ],
    order: 'mixed',
  },
  {
    slug: 'workout',
    category: 'mood',
    match: [
      {
        tags: ['energetic', 'powerful', 'workout', 'sport', 'motivation', 'motivational', 'party'],
      },
      { speeds: ['high', 'veryhigh'], genres: PARTY_GENRES },
    ],
    order: 'mixed',
  },
  {
    slug: 'slow-and-soft',
    category: 'energy',
    // Jamendo rates almost every track `medium`, so the tags carry most of the energy.
    match: [
      { speeds: ['verylow', 'low'] },
      { tags: ['soft', 'peaceful', 'calm', 'ballad', 'relaxing', 'gentle'] },
    ],
    order: 'mixed',
  },
  {
    slug: 'full-speed',
    category: 'energy',
    match: [
      { speeds: ['high', 'veryhigh'] },
      { tags: ['energetic', 'euphoric', 'upbeat', 'powerful'] },
    ],
    order: 'mixed',
  },
  era('era-2000s', 2000, 2009),
  era('era-early-2010s', 2010, 2013),
  era('era-mid-2010s', 2014, 2015),
  era('era-2016-on', 2016, 9999),
  { slug: 'hidden-gems', category: 'discover', match: [], order: 'leastPlayed' },
  {
    slug: 'instrumental-only',
    category: 'discover',
    match: [{ instrumental: true }],
    order: 'popular',
  },
  { slug: 'new-on-waven', category: 'discover', match: [], order: 'newest' },
] as const satisfies readonly EditorialPlaylist[];

export type EditorialSlug = (typeof EDITORIAL_PLAYLISTS)[number]['slug'];
export const EDITORIAL_SLUGS: readonly EditorialSlug[] = EDITORIAL_PLAYLISTS.map(
  (playlist) => playlist.slug,
);

export function findEditorialPlaylist(slug: string): EditorialPlaylist | undefined {
  return EDITORIAL_PLAYLISTS.find((playlist) => playlist.slug === slug);
}

/** The facts about a public track that the rules look at. */
export interface ExploreCandidate {
  id: string;
  genres: readonly string[];
  tags: readonly string[];
  speed: TrackSpeed | null;
  instrumental: boolean | null;
  year: number | null;
  playCount: number;
  /** Epoch milliseconds. */
  addedAt: number;
  coverKey: string | null;
}

/** Longest list a playlist shows. */
export const MAX_PLAYLIST_TRACKS = 50;
/** Playlists with fewer tracks are not listed (the data cannot support them yet). */
export const MIN_PLAYLIST_TRACKS = 5;

export function matches(matcher: Matcher, track: ExploreCandidate): boolean {
  if (matcher.genres && !matcher.genres.some((tag) => track.genres.includes(tag))) {
    return false;
  }
  if (
    matcher.tags &&
    !matcher.tags.some((tag) => track.tags.includes(tag) || track.genres.includes(tag))
  ) {
    return false;
  }
  if (matcher.speeds && (track.speed === null || !matcher.speeds.includes(track.speed))) {
    return false;
  }
  if (matcher.instrumental !== undefined && track.instrumental !== matcher.instrumental) {
    return false;
  }
  if (
    matcher.years &&
    (track.year === null || track.year < matcher.years[0] || track.year > matcher.years[1])
  ) {
    return false;
  }
  return true;
}

/** FNV-1a: a cheap, stable hash, so a "mixed" playlist keeps its order between visits. */
export function stableHash(value: string): number {
  let hash = 0x811c9dc5;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/** The playlist's tracks, in order, capped at `MAX_PLAYLIST_TRACKS`. */
export function resolvePlaylist(
  playlist: EditorialPlaylist,
  candidates: readonly ExploreCandidate[],
): ExploreCandidate[] {
  const picked = candidates.filter(
    (track) =>
      playlist.match.length === 0 || playlist.match.some((matcher) => matches(matcher, track)),
  );
  const mix = (track: ExploreCandidate) => stableHash(`${playlist.slug}:${track.id}`);
  const compare: Record<PlaylistOrder, (a: ExploreCandidate, b: ExploreCandidate) => number> = {
    popular: (a, b) => b.playCount - a.playCount || mix(a) - mix(b),
    mixed: (a, b) => mix(a) - mix(b),
    leastPlayed: (a, b) => a.playCount - b.playCount || mix(a) - mix(b),
    newest: (a, b) => b.addedAt - a.addedAt || mix(a) - mix(b),
  };
  return picked.sort(compare[playlist.order]).slice(0, MAX_PLAYLIST_TRACKS);
}

/** Up to 4 distinct album covers, in playlist order, like a user playlist's mosaic. */
export function mosaicKeys(tracks: readonly ExploreCandidate[], size = 4): string[] {
  const keys: string[] = [];
  for (const track of tracks) {
    if (track.coverKey && !keys.includes(track.coverKey)) {
      keys.push(track.coverKey);
      if (keys.length === size) {
        break;
      }
    }
  }
  return keys;
}
