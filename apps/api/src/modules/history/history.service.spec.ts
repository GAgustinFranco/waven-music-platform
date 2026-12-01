import { NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import { type DataSource, type EntityManager, IsNull, type Repository } from 'typeorm';
import { type CatalogMapper } from '../catalog/catalog.mapper.js';
import { type CatalogService } from '../catalog/catalog.service.js';
import { Track, TrackStatus } from '../catalog/entities/track.entity.js';
import { type RecordPlayDto } from './history.dto.js';
import { HistoryService, requiredPlayMs } from './history.service.js';
import { PlayContext, type PlayHistory } from './play-history.entity.js';

const PLAY_ID = '5b0c6f4e-3c1a-4c3e-9a8e-2f6f1d7c9b10';
const TRACK_ID = 'a1f3d3a4-7e0e-4b8e-8f3c-6f9e2c1d0b2a';

function setup(durationMs: number | null = 180_000, inserted: unknown[] = [{ id: 'row-1' }]) {
  const manager = {
    query: vi.fn().mockResolvedValue(inserted),
    increment: vi.fn().mockResolvedValue({ affected: 1 }),
  };
  const dataSource = {
    transaction: vi.fn((work: (m: EntityManager) => Promise<unknown>) =>
      work(manager as unknown as EntityManager),
    ),
  };
  const catalog = {
    findReadyTrack: vi.fn().mockResolvedValue({ id: TRACK_ID, durationMs } as Track),
  };
  const rows: PlayHistory[] = [];
  const builder = {
    withDeleted: vi.fn().mockReturnThis(),
    innerJoinAndSelect: vi.fn().mockReturnThis(),
    where: vi.fn().mockReturnThis(),
    andWhere: vi.fn().mockReturnThis(),
    orderBy: vi.fn().mockReturnThis(),
    addOrderBy: vi.fn().mockReturnThis(),
    limit: vi.fn().mockReturnThis(),
    getMany: vi.fn(() => Promise.resolve(rows)),
  };
  const history = {
    createQueryBuilder: vi.fn(() => builder),
    update: vi.fn().mockResolvedValue({ affected: 1 }),
  };
  const mapper = { track: vi.fn((track: Track) => ({ id: track.id })) };
  const service = new HistoryService(
    catalog as unknown as CatalogService,
    mapper as unknown as CatalogMapper,
    dataSource as unknown as DataSource,
    history as unknown as Repository<PlayHistory>,
  );
  return { service, manager, dataSource, catalog, rows, builder, history };
}

function entry(id: string, track: Partial<Track> = {}): PlayHistory {
  return {
    id,
    playedAt: new Date('2026-11-21T10:00:00.000Z'),
    context: PlayContext.Search,
    track: { id: TRACK_ID, status: TrackStatus.Ready, deletedAt: null, ...track } as Track,
  } as PlayHistory;
}

const play = (msPlayed: number): RecordPlayDto => ({
  playId: PLAY_ID,
  trackId: TRACK_ID,
  msPlayed,
  context: PlayContext.Album,
});

describe('requiredPlayMs', () => {
  it('is 30 s for long tracks and the whole track (minus 1 s of tolerance) for short ones', () => {
    expect(requiredPlayMs(180_000)).toBe(30_000);
    expect(requiredPlayMs(30_500)).toBe(29_500);
    expect(requiredPlayMs(12_500)).toBe(11_500);
    expect(requiredPlayMs(400)).toBe(0);
  });

  it('falls back to 30 s when the duration is unknown', () => {
    expect(requiredPlayMs(null)).toBe(30_000);
    expect(requiredPlayMs(0)).toBe(30_000);
  });
});

describe('HistoryService', () => {
  it('records a play of 30 s or more and increments playCount', async () => {
    const { service, manager } = setup();

    await expect(service.record('user-1', play(30_000))).resolves.toBe(true);

    expect(manager.query).toHaveBeenCalledWith(expect.stringContaining('ON CONFLICT'), [
      'user-1',
      TRACK_ID,
      PLAY_ID,
      30_000,
      PlayContext.Album,
    ]);
    expect(manager.increment).toHaveBeenCalledWith(Track, { id: TRACK_ID }, 'playCount', 1);
  });

  it('rejects a play under 30 s with PLAY_TOO_SHORT and writes nothing', async () => {
    const { service, dataSource } = setup();

    const error: unknown = await service
      .record('user-1', play(29_999))
      .catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(UnprocessableEntityException);
    expect((error as UnprocessableEntityException).getResponse()).toMatchObject({
      code: 'PLAY_TOO_SHORT',
    });
    expect(dataSource.transaction).not.toHaveBeenCalled();
  });

  it('accepts a short track once it was played in full', async () => {
    const { service, manager } = setup(20_000);

    await expect(service.record('user-1', play(19_000))).resolves.toBe(true);
    await expect(service.record('user-1', play(18_999))).rejects.toBeInstanceOf(
      UnprocessableEntityException,
    );
    expect(manager.increment).toHaveBeenCalledTimes(1);
  });

  it('does not count a repeated playId twice', async () => {
    const { service, manager } = setup(180_000, []);

    await expect(service.record('user-1', play(45_000))).resolves.toBe(false);

    expect(manager.increment).not.toHaveBeenCalled();
  });

  it('propagates 404 for a track that is not playable', async () => {
    const { service, catalog, dataSource } = setup();
    catalog.findReadyTrack.mockRejectedValue(new NotFoundException({ code: 'TRACK_NOT_FOUND' }));

    await expect(service.record('user-1', play(60_000))).rejects.toBeInstanceOf(NotFoundException);
    expect(dataSource.transaction).not.toHaveBeenCalled();
  });

  describe('remove', () => {
    it("hides only the user's own visible entry", async () => {
      const { service, history } = setup();

      await service.remove('user-1', 'e1');

      expect(history.update).toHaveBeenCalledWith(
        { id: 'e1', userId: 'user-1', hiddenAt: IsNull() },
        { hiddenAt: expect.any(Function) as unknown },
      );
    });

    it("is a 404 for an unknown, removed or someone else's entry", async () => {
      const { service, history } = setup();
      history.update.mockResolvedValue({ affected: 0 });

      const error: unknown = await service
        .remove('user-1', 'e1')
        .catch((caught: unknown) => caught);

      expect(error).toBeInstanceOf(NotFoundException);
      expect((error as NotFoundException).getResponse()).toMatchObject({
        code: 'HISTORY_ENTRY_NOT_FOUND',
      });
    });
  });

  describe('list', () => {
    it('skips entries removed from the history', async () => {
      const { service, builder } = setup();

      await service.list('user-1', 20);

      expect(builder.where).toHaveBeenCalledWith(
        expect.stringContaining('entry.hiddenAt IS NULL'),
        {
          userId: 'user-1',
        },
      );
    });

    it('fetches one extra row and returns the last item of the page as the cursor', async () => {
      const { service, rows, builder } = setup();
      rows.push(entry('e1'), entry('e2'), entry('e3'));

      const page = await service.list('user-1', 2);

      expect(builder.limit).toHaveBeenCalledWith(3);
      expect(builder.andWhere).not.toHaveBeenCalled();
      expect(page.items.map((item) => item.id)).toEqual(['e1', 'e2']);
      expect(page.nextCursor).toBe('e2');
    });

    it('has no cursor on the last page and filters after the given cursor', async () => {
      const { service, rows, builder } = setup();
      rows.push(entry('e3'));

      const page = await service.list('user-1', 2, 'e2');

      expect(builder.andWhere).toHaveBeenCalledWith(expect.stringContaining('<'), {
        cursor: 'e2',
      });
      expect(page.nextCursor).toBeNull();
    });

    it('keeps deleted tracks as unavailable', async () => {
      const { service, rows, builder } = setup();
      rows.push(entry('e1', { deletedAt: new Date() }), entry('e2'));

      const page = await service.list('user-1', 20);

      expect(builder.withDeleted).toHaveBeenCalled();
      expect(page.items.map((item) => item.available)).toEqual([false, true]);
      expect(page.items[0]).toMatchObject({
        playedAt: '2026-11-21T10:00:00.000Z',
        context: PlayContext.Search,
      });
    });
  });
});
