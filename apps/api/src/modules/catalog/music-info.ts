/** Jamendo's tempo scale (`musicinfo.speed`). */
export const TRACK_SPEEDS = ['verylow', 'low', 'medium', 'high', 'veryhigh'] as const;
export type TrackSpeed = (typeof TRACK_SPEEDS)[number];

/** The `musicinfo` block Jamendo returns with `include=musicinfo`. Every field may be missing. */
export interface JamendoMusicInfo {
  vocalinstrumental?: string;
  speed?: string;
  tags?: { genres?: unknown; vartags?: unknown };
}

/** What the catalog stores from it on each track. */
export interface TrackMusicInfo {
  genres: string[];
  tags: string[];
  speed: TrackSpeed | null;
  instrumental: boolean | null;
}

const MAX_TAGS = 20;

/** `Hip-Hop` and `hip hop` both become `hiphop`, so rules match either spelling. */
export function normalizeTag(tag: string): string {
  return tag.toLowerCase().replace(/[^a-z0-9]+/g, '');
}

function tagList(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }
  const tags = value
    .filter((tag): tag is string => typeof tag === 'string')
    .map(normalizeTag)
    .filter((tag) => tag.length > 0 && tag.length <= 40);
  return [...new Set(tags)].slice(0, MAX_TAGS);
}

/** Maps Jamendo's free-form metadata to the catalog columns, dropping anything unknown. */
export function toTrackMusicInfo(info: JamendoMusicInfo | null | undefined): TrackMusicInfo {
  const speed = TRACK_SPEEDS.find((value) => value === info?.speed) ?? null;
  const vocal = info?.vocalinstrumental;
  return {
    genres: tagList(info?.tags?.genres),
    tags: tagList(info?.tags?.vartags),
    speed,
    instrumental: vocal === 'instrumental' ? true : vocal === 'vocal' ? false : null,
  };
}
