import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CatalogMapper } from '../catalog/catalog.mapper.js';
import { CatalogService } from '../catalog/catalog.service.js';
import { type ImageSetDto } from '../catalog/dto/catalog.dto.js';
import { TrackStatus } from '../catalog/entities/track.entity.js';
import { type TrackSpeed } from '../catalog/music-info.js';
import {
  EDITORIAL_PLAYLISTS,
  EXPLORE_CATEGORIES,
  type EditorialPlaylist,
  type EditorialSlug,
  type ExploreCandidate,
  findEditorialPlaylist,
  MIN_PLAYLIST_TRACKS,
  mosaicKeys,
  resolvePlaylist,
} from './editorial-playlists.js';
import {
  type ExploreDto,
  type ExplorePlaylistDetailDto,
  type ExplorePlaylistDto,
  type SavedPlaylistsDto,
} from './explore.dto.js';
import { SavedPlaylist } from './saved-playlist.entity.js';

interface CandidateRow {
  id: string;
  genres: string[];
  tags: string[];
  speed: TrackSpeed | null;
  instrumental: boolean | null;
  play_count: number;
  created_at: Date;
  year: number | null;
  cover_key: string | null;
}

export const editorialNotFound = () =>
  new NotFoundException({
    code: 'EDITORIAL_PLAYLIST_NOT_FOUND',
    message: 'Explore playlist not found',
  });

/**
 * Explore's curated playlists and the user's saved ones. The rules run in
 * memory over a light projection of the public catalog: a few hundred rows,
 * one query per request, and no derived data to keep in sync.
 */
@Injectable()
export class ExploreService {
  constructor(
    @InjectRepository(SavedPlaylist) private readonly saved: Repository<SavedPlaylist>,
    private readonly catalog: CatalogService,
    private readonly mapper: CatalogMapper,
  ) {}

  async overview(): Promise<ExploreDto> {
    const candidates = await this.candidates();
    const categories = EXPLORE_CATEGORIES.map((id) => ({
      id,
      playlists: EDITORIAL_PLAYLISTS.filter((playlist) => playlist.category === id)
        .map((playlist) => this.summary(playlist, resolvePlaylist(playlist, candidates)))
        .filter((playlist) => playlist.trackCount >= MIN_PLAYLIST_TRACKS),
    }));
    return { categories: categories.filter((category) => category.playlists.length > 0) };
  }

  async detail(userId: string, slug: string): Promise<ExplorePlaylistDetailDto> {
    const playlist = findEditorialPlaylist(slug);
    if (!playlist) {
      throw editorialNotFound();
    }
    const [candidates, saved] = await Promise.all([
      this.candidates(),
      this.saved.existsBy({ userId, slug }),
    ]);
    const picked = resolvePlaylist(playlist, candidates);
    const ids = picked.map((track) => track.id);
    const tracks =
      ids.length === 0
        ? []
        : await this.catalog.readyTracks().andWhere('track.id IN (:...ids)', { ids }).getMany();
    const byId = new Map(tracks.map((track) => [track.id, track]));
    const ordered = ids.flatMap((id) => byId.get(id) ?? []);
    return {
      ...this.summary(playlist, picked),
      trackCount: ordered.length,
      durationMs: ordered.reduce((sum, track) => sum + (track.durationMs ?? 0), 0),
      saved,
      tracks: ordered.map((track) => this.mapper.track(track)),
    };
  }

  async listSaved(userId: string): Promise<SavedPlaylistsDto> {
    const rows = await this.saved.find({
      where: { userId },
      order: { savedAt: 'DESC', slug: 'ASC' },
    });
    const known = rows.flatMap((row) => {
      const playlist = findEditorialPlaylist(row.slug);
      return playlist ? [{ row, playlist }] : [];
    });
    if (known.length === 0) {
      return { items: [] };
    }
    const candidates = await this.candidates();
    return {
      items: known.map(({ row, playlist }) => ({
        ...this.summary(playlist, resolvePlaylist(playlist, candidates)),
        savedAt: row.savedAt.toISOString(),
      })),
    };
  }

  /** Idempotent; 404 `EDITORIAL_PLAYLIST_NOT_FOUND` for an unknown slug. */
  async save(userId: string, slug: string): Promise<void> {
    if (!findEditorialPlaylist(slug)) {
      throw editorialNotFound();
    }
    await this.saved.createQueryBuilder().insert().values({ userId, slug }).orIgnore().execute();
  }

  /** Idempotent, and works on retired slugs too. */
  async unsave(userId: string, slug: string): Promise<void> {
    await this.saved.delete({ userId, slug });
  }

  private summary(playlist: EditorialPlaylist, tracks: ExploreCandidate[]): ExplorePlaylistDto {
    return {
      slug: playlist.slug as EditorialSlug,
      category: playlist.category,
      trackCount: tracks.length,
      covers: mosaicKeys(tracks).flatMap((key): ImageSetDto[] => {
        const image = this.mapper.imageSet(key);
        return image ? [image] : [];
      }),
    };
  }

  /** Every public track, reduced to what the rules read. */
  private async candidates(): Promise<ExploreCandidate[]> {
    const rows: CandidateRow[] = await this.saved.query(
      `SELECT "t"."id", "t"."genres", "t"."tags", "t"."speed", "t"."instrumental", "t"."play_count",
              "t"."created_at", EXTRACT(YEAR FROM "a"."release_date")::int AS "year", "a"."cover_key"
         FROM "tracks" "t"
         JOIN "albums" "a" ON "a"."id" = "t"."album_id"
        WHERE "t"."status" = $1 AND "t"."deleted_at" IS NULL`,
      [TrackStatus.Ready],
    );
    return rows.map((row) => ({
      id: row.id,
      genres: row.genres,
      tags: row.tags,
      speed: row.speed,
      instrumental: row.instrumental,
      year: row.year,
      playCount: row.play_count,
      addedAt: row.created_at.getTime(),
      coverKey: row.cover_key,
    }));
  }
}
