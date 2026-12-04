import { DataSource } from 'typeorm';
import { Track } from '../src/modules/catalog/entities/track.entity.js';
import {
  createCatalogContext,
  loadEnvFiles,
  scriptLogger as logger,
} from './lib/catalog-script.js';
import { fetchMusicInfo, jamendoClientId } from './lib/jamendo.js';

/**
 * Backfills Jamendo's genres, tags, tempo and vocal/instrumental flag, which
 * feed Explore's playlists, on tracks seeded before they were stored. Only
 * metadata is requested: no audio is downloaded and nothing is transcoded.
 *
 *   pnpm catalog:music-info              # tracks without music info yet
 *   pnpm catalog:music-info -- --refresh # every Jamendo track
 *   pnpm catalog:music-info:prod         # same, with apps/api/.env.production
 */

loadEnvFiles();
const clientId = jamendoClientId();
const refresh = process.argv.includes('--refresh');

const app = await createCatalogContext();
try {
  const updated = await fetchMusicInfo(clientId, app.get(DataSource).getRepository(Track), {
    refresh,
    log: logger.log,
  });
  logger.log(`Done: music info stored on ${updated} Jamendo tracks.`);
} finally {
  await app.close();
}
