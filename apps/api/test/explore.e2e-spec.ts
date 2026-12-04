import request from 'supertest';
import { DataSource } from 'typeorm';
import { TrackStatus } from '../src/modules/catalog/entities/track.entity.js';
import { insertCatalog } from './fixtures.js';
import { createTestApp, resetDatabase, type TestApp, testLogin } from './utils.js';

interface Summary {
  slug: string;
  category: string;
  trackCount: number;
  covers: unknown[];
}

interface Overview {
  categories: { id: string; playlists: Summary[] }[];
}

describe('Explore and saved playlists (e2e)', () => {
  let ctx: TestApp;
  let listener: { Authorization: string };
  let other: { Authorization: string };
  let rockIds: string[];

  beforeAll(async () => {
    ctx = await createTestApp();
    await resetDatabase(ctx.app);
    const db = ctx.app.get(DataSource);
    const rock = await insertCatalog(ctx.app, {
      artist: 'Rock Artist',
      album: 'Rock Album',
      tracks: [
        ...Array.from({ length: 6 }, (_, index) => ({ title: `Rock ${index}`, playCount: index })),
        { title: 'Rock deleted', deleted: true },
        { title: 'Rock pending', status: TrackStatus.Pending },
      ],
    });
    rockIds = rock.trackIds.slice(0, 6);
    await db.query(
      `UPDATE "tracks" SET "genres" = '{rock}', "speed" = 'high', "instrumental" = false WHERE "album_id" = $1`,
      [rock.albumId],
    );
    await db.query(`UPDATE "albums" SET "release_date" = '2014-05-01' WHERE "id" = $1`, [
      rock.albumId,
    ]);
    const pop = await insertCatalog(ctx.app, {
      artist: 'Pop Artist',
      album: 'Pop Album',
      tracks: [{ title: 'Pop 0' }, { title: 'Pop 1' }],
    });
    await db.query(`UPDATE "tracks" SET "genres" = '{pop}' WHERE "album_id" = $1`, [pop.albumId]);

    listener = {
      Authorization: `Bearer ${(await testLogin(ctx.server, { email: 'listener@waven.test' })).accessToken}`,
    };
    other = {
      Authorization: `Bearer ${(await testLogin(ctx.server, { email: 'other@waven.test' })).accessToken}`,
    };
  });

  afterAll(async () => {
    await ctx?.app.close();
  });

  beforeEach(async () => {
    await ctx.app.get(DataSource).query('TRUNCATE TABLE "saved_playlists"');
  });

  const api = () => request(ctx.server);

  it('needs a session', async () => {
    await api().get('/browse/explore').expect(401);
    await api().get('/me/saved-playlists').expect(401);
  });

  it('groups the playlists the catalog can fill, in category order', async () => {
    const { body } = (await api().get('/browse/explore').set(listener).expect(200)) as {
      body: Overview;
    };
    const slugs = (id: string) =>
      body.categories.find((category) => category.id === id)?.playlists.map((p) => p.slug) ?? [];

    expect(body.categories.map((category) => category.id)).toEqual([
      'genre',
      'mood',
      'energy',
      'era',
      'discover',
    ]);
    // Only public tracks count, and pop has too few of them to be listed.
    const rock = body.categories[0]?.playlists.find((p) => p.slug === 'rock-indie');
    expect(rock).toMatchObject({ category: 'genre', trackCount: 6 });
    expect(slugs('genre')).not.toContain('pop');
    expect(slugs('mood')).toEqual(['workout']);
    expect(slugs('energy')).toEqual(['full-speed']);
    expect(slugs('era')).toEqual(['era-mid-2010s']);
    expect(slugs('discover')).toEqual(['hidden-gems', 'new-on-waven']);
    expect(body.categories[4]?.playlists.find((p) => p.slug === 'hidden-gems')?.trackCount).toBe(8);
  });

  it('serves a playlist with its public tracks', async () => {
    const { body } = await api().get('/browse/explore/rock-indie').set(listener).expect(200);
    expect(body).toMatchObject({ slug: 'rock-indie', trackCount: 6, saved: false });
    expect(body.durationMs).toBe(6 * 180_000);
    // Most played first.
    expect(body.tracks.map((track: { id: string }) => track.id)).toEqual([...rockIds].reverse());
    expect(body.tracks[0]).toMatchObject({ title: 'Rock 5', artist: { name: 'Rock Artist' } });
  });

  it('answers 404 for an unknown playlist', async () => {
    const { body } = await api().get('/browse/explore/nope').set(listener).expect(404);
    expect(body.code).toBe('EDITORIAL_PLAYLIST_NOT_FOUND');
    await api().put('/me/saved-playlists/nope').set(listener).expect(404);
  });

  it('saves and removes playlists idempotently, per user', async () => {
    await api().put('/me/saved-playlists/rock-indie').set(listener).expect(204);
    await api().put('/me/saved-playlists/rock-indie').set(listener).expect(204);
    await api().put('/me/saved-playlists/hidden-gems').set(listener).expect(204);

    const saved = await api().get('/me/saved-playlists').set(listener).expect(200);
    expect(saved.body.items.map((item: Summary) => item.slug)).toEqual([
      'hidden-gems',
      'rock-indie',
    ]);
    expect(saved.body.items[1]).toMatchObject({ category: 'genre', trackCount: 6 });
    expect(saved.body.items[1].savedAt).toEqual(expect.any(String));

    const detail = await api().get('/browse/explore/rock-indie').set(listener).expect(200);
    expect(detail.body.saved).toBe(true);
    const othersView = await api().get('/browse/explore/rock-indie').set(other).expect(200);
    expect(othersView.body.saved).toBe(false);
    expect((await api().get('/me/saved-playlists').set(other).expect(200)).body.items).toEqual([]);

    await api().delete('/me/saved-playlists/rock-indie').set(listener).expect(204);
    await api().delete('/me/saved-playlists/rock-indie').set(listener).expect(204);
    const after = await api().get('/me/saved-playlists').set(listener).expect(200);
    expect(after.body.items.map((item: Summary) => item.slug)).toEqual(['hidden-gems']);
  });

  it('ignores saved slugs that were retired', async () => {
    const db = ctx.app.get(DataSource);
    const [user] = (await db.query(`SELECT "id" FROM "users" WHERE "email" = $1`, [
      'listener@waven.test',
    ])) as { id: string }[];
    await db.query(`INSERT INTO "saved_playlists" ("user_id", "slug") VALUES ($1, 'retired')`, [
      user?.id,
    ]);
    const { body } = await api().get('/me/saved-playlists').set(listener).expect(200);
    expect(body.items).toEqual([]);
    await api().delete('/me/saved-playlists/retired').set(listener).expect(204);
  });
});
