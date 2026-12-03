import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { type APIRequestContext, expect, request } from '@playwright/test';
import { API_URL } from '../playwright.config';
import { COVER_PNG, type SeededCatalog, sineWav, STATE_FILE } from './fixtures';

const READY_TIMEOUT_MS = 60_000;

async function created<T>(response: Awaited<ReturnType<APIRequestContext['post']>>): Promise<T> {
  expect(response.ok(), `${response.url()} → ${response.status()}`).toBe(true);
  return (await response.json()) as T;
}

/**
 * Uploads one album with a ready track through the admin API (the same path an
 * admin takes), so the journey can stream real transcoded audio.
 */
export default async function globalSetup(): Promise<void> {
  const unique = Date.now().toString(36);
  const catalog: Omit<SeededCatalog, 'albumId'> = {
    artist: `E2E Artist ${unique}`,
    albumTitle: `E2E Album ${unique}`,
    trackTitle: `E2E Tone ${unique}`,
  };

  const api = await request.newContext({ baseURL: API_URL });
  try {
    const { accessToken } = await created<{ accessToken: string }>(
      await api.post('/auth/test-login', {
        data: { email: 'admin@e2e.test', displayName: 'E2E Admin', admin: true },
      }),
    );
    const headers = { Authorization: `Bearer ${accessToken}` };

    const artist = await created<{ id: string }>(
      await api.post('/admin/artists', { headers, data: { name: catalog.artist } }),
    );
    const album = await created<{ id: string }>(
      await api.post('/admin/albums', {
        headers,
        data: { artistId: artist.id, title: catalog.albumTitle, releaseDate: '2026-01-15' },
      }),
    );
    await created(
      await api.post(`/admin/albums/${album.id}/cover`, {
        headers,
        multipart: { file: { name: 'cover.png', mimeType: 'image/png', buffer: COVER_PNG } },
      }),
    );
    const track = await created<{ id: string }>(
      await api.post('/admin/tracks', {
        headers,
        data: { albumId: album.id, title: catalog.trackTitle, trackNumber: 1 },
      }),
    );
    await created(
      await api.post(`/admin/tracks/${track.id}/audio`, {
        headers,
        multipart: { file: { name: 'tone.wav', mimeType: 'audio/wav', buffer: sineWav() } },
      }),
    );

    await expect
      .poll(
        async () => {
          const response = await api.get(`/admin/tracks/${track.id}`, { headers });
          return ((await response.json()) as { status: string }).status;
        },
        { timeout: READY_TIMEOUT_MS, message: 'the uploaded track never became ready' },
      )
      .toBe('ready');

    mkdirSync(dirname(STATE_FILE), { recursive: true });
    writeFileSync(STATE_FILE, JSON.stringify({ ...catalog, albumId: album.id }));
  } finally {
    await api.dispose();
  }
}
