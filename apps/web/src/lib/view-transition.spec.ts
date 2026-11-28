import { describe, expect, it } from 'vitest';
import { coverTransitionName, coverTransitionNameForHref } from './view-transition';

const ID = '3f2b8c1e-9a4d-4e6f-8b7a-1c2d3e4f5a6b';

describe('coverTransitionNameForHref', () => {
  it('names album, artist and playlist links like their page header', () => {
    expect(coverTransitionNameForHref(`/albums/${ID}`)).toBe(coverTransitionName('album', ID));
    expect(coverTransitionNameForHref(`/artists/${ID}`)).toBe(coverTransitionName('artist', ID));
    expect(coverTransitionNameForHref(`/playlists/${ID}`)).toBe(
      coverTransitionName('playlist', ID),
    );
  });

  it('ignores letter case in the id', () => {
    expect(coverTransitionNameForHref(`/albums/${ID.toUpperCase()}`)).toBe(
      coverTransitionName('album', ID),
    );
  });

  it('returns null for pages without a header cover', () => {
    expect(coverTransitionNameForHref('/favorites')).toBeNull();
    expect(coverTransitionNameForHref('/history')).toBeNull();
    expect(coverTransitionNameForHref(`/albums/${ID}/extra`)).toBeNull();
    expect(coverTransitionNameForHref('/albums/not-a-uuid')).toBeNull();
  });
});
