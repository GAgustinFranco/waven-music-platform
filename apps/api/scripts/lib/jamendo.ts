import { IsNull, type Repository } from 'typeorm';
import { CatalogSource } from '../../src/modules/catalog/entities/catalog-source.js';
import { type Track } from '../../src/modules/catalog/entities/track.entity.js';
import { type JamendoMusicInfo, toTrackMusicInfo } from '../../src/modules/catalog/music-info.js';

const API = 'https://api.jamendo.com/v3.0';
export const REQUEST_TIMEOUT_MS = 60_000;
/** Ids per `tracks?id=…` request: Jamendo takes at most 50 values per parameter. */
const MUSIC_INFO_BATCH = 50;

interface JamendoResponse<T> {
  headers: { status: string; code: number; error_message: string };
  results: T[];
}

/**
 * GET that always reads the whole body, even on errors. Leaving a response body
 * unread can crash undici when the server closes the socket, so nothing here
 * streams. Transient failures are retried once.
 */
export async function getBytes(url: URL | string, timeoutMs: number): Promise<Buffer> {
  for (let attempt = 1; ; attempt += 1) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
      const data = Buffer.from(await response.arrayBuffer());
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      return data;
    } catch (error: unknown) {
      if (attempt >= 2) {
        throw error;
      }
    }
  }
}

/** Reads `JAMENDO_CLIENT_ID`, or exits with a hint. */
export function jamendoClientId(): string {
  const clientId = process.env['JAMENDO_CLIENT_ID'];
  if (!clientId) {
    console.error('JAMENDO_CLIENT_ID is missing. Get one at https://devportal.jamendo.com');
    process.exit(1);
  }
  return clientId;
}

export async function jamendo<T>(
  clientId: string,
  path: string,
  params: Record<string, string>,
): Promise<T[]> {
  const url = new URL(`${API}/${path}/`);
  url.search = new URLSearchParams({ client_id: clientId, format: 'json', ...params }).toString();
  const body = JSON.parse(
    (await getBytes(url, REQUEST_TIMEOUT_MS)).toString('utf8'),
  ) as JamendoResponse<T>;
  if (body.headers.status !== 'success') {
    throw new Error(`Jamendo ${path} failed: ${body.headers.error_message}`);
  }
  return body.results;
}

interface JamendoTrackInfo {
  id: string;
  musicinfo?: JamendoMusicInfo;
}

/**
 * Stores Jamendo's genres, tags, tempo and vocal/instrumental flag on the
 * Jamendo tracks that do not have them yet (or on all of them with `refresh`).
 * Only metadata is requested, so it is quick and safe to run against
 * production. Resolves to the number of tracks updated.
 */
export async function fetchMusicInfo(
  clientId: string,
  tracks: Repository<Track>,
  { refresh = false, log = (_: string) => {} } = {},
): Promise<number> {
  const pending = await tracks.find({
    select: { id: true, sourceId: true },
    where: {
      source: CatalogSource.Jamendo,
      ...(refresh ? {} : { musicInfoAt: IsNull() }),
    },
  });
  const bySourceId = new Map(
    pending.flatMap((track) => (track.sourceId ? [[track.sourceId, track.id] as const] : [])),
  );
  const sourceIds = [...bySourceId.keys()];
  let updated = 0;
  for (let start = 0; start < sourceIds.length; start += MUSIC_INFO_BATCH) {
    const batch = sourceIds.slice(start, start + MUSIC_INFO_BATCH);
    const results = await jamendo<JamendoTrackInfo>(clientId, 'tracks', {
      // URLSearchParams encodes the spaces as `+`, Jamendo's list separator.
      id: batch.join(' '),
      include: 'musicinfo',
      limit: String(MUSIC_INFO_BATCH),
    });
    const infos = new Map(results.map((result) => [String(result.id), result.musicinfo]));
    for (const sourceId of batch) {
      const id = bySourceId.get(sourceId);
      // A track Jamendo did not return stays pending, so the next run asks again.
      if (!id || !infos.has(sourceId)) {
        continue;
      }
      await tracks.update(
        { id },
        { ...toTrackMusicInfo(infos.get(sourceId)), musicInfoAt: new Date() },
      );
      updated += 1;
    }
    log(`Music info: ${Math.min(start + MUSIC_INFO_BATCH, sourceIds.length)}/${sourceIds.length}`);
  }
  return updated;
}
