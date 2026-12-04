import { describe, expect, it } from 'vitest';
import { en } from '@/lib/i18n/messages/en';
import { es } from '@/lib/i18n/messages/es';
import { playlistDisplayName } from './playlist-name';

describe('playlistDisplayName', () => {
  it.each([
    ['My Playlist #3', 'Mi playlist #3'],
    ['Mi playlist #12', 'Mi playlist #12'],
  ])('shows the default name %s in Spanish', (name, expected) => {
    expect(playlistDisplayName(name, es)).toBe(expected);
  });

  it.each([
    ['Mi playlist #3', 'My Playlist #3'],
    ['My Playlist #1', 'My Playlist #1'],
  ])('shows the default name %s in English', (name, expected) => {
    expect(playlistDisplayName(name, en)).toBe(expected);
  });

  it.each([
    'Road trip',
    'My Playlist',
    'My Playlist #',
    'My Playlist #3 remix',
    'my playlist #3',
    'Mi playlist #3a',
  ])('keeps the user-chosen name %s as typed', (name) => {
    expect(playlistDisplayName(name, es)).toBe(name);
    expect(playlistDisplayName(name, en)).toBe(name);
  });
});
