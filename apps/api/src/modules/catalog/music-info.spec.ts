import { normalizeTag, toTrackMusicInfo } from './music-info.js';

describe('normalizeTag', () => {
  it('folds case, spaces and punctuation', () => {
    expect(normalizeTag('Hip-Hop')).toBe('hiphop');
    expect(normalizeTag('drum n bass')).toBe('drumnbass');
    expect(normalizeTag('R&B')).toBe('rb');
  });
});

describe('toTrackMusicInfo', () => {
  it('maps Jamendo musicinfo to the catalog columns', () => {
    expect(
      toTrackMusicInfo({
        vocalinstrumental: 'instrumental',
        speed: 'high',
        tags: { genres: ['Electronic', 'electronic', 'Hip-Hop'], vartags: ['happy', 'Summer'] },
      }),
    ).toEqual({
      genres: ['electronic', 'hiphop'],
      tags: ['happy', 'summer'],
      speed: 'high',
      instrumental: true,
    });
  });

  it('reads vocal tracks', () => {
    expect(toTrackMusicInfo({ vocalinstrumental: 'vocal' }).instrumental).toBe(false);
  });

  it('drops unknown or malformed values', () => {
    expect(
      toTrackMusicInfo({
        vocalinstrumental: 'both',
        speed: 'ludicrous',
        tags: { genres: 'rock', vartags: [1, null, '', '!!!', 'x'.repeat(41), 'calm'] },
      }),
    ).toEqual({ genres: [], tags: ['calm'], speed: null, instrumental: null });
  });

  it('accepts a missing block', () => {
    expect(toTrackMusicInfo(undefined)).toEqual({
      genres: [],
      tags: [],
      speed: null,
      instrumental: null,
    });
  });

  it('caps the number of tags', () => {
    const many = Array.from({ length: 30 }, (_, index) => `tag${index}`);
    expect(toTrackMusicInfo({ tags: { vartags: many } }).tags).toHaveLength(20);
  });
});
