import { ApiProperty } from '@nestjs/swagger';
import { ImageSetDto, TrackDto } from '../catalog/dto/catalog.dto.js';
import {
  EDITORIAL_SLUGS,
  EXPLORE_CATEGORIES,
  type EditorialSlug,
  type ExploreCategory,
} from './editorial-playlists.js';

export class ExplorePlaylistDto {
  @ApiProperty({
    enum: EDITORIAL_SLUGS,
    enumName: 'EditorialSlug',
    description: 'Stable id; the web translates its name and description.',
  })
  slug: EditorialSlug;

  @ApiProperty({ enum: EXPLORE_CATEGORIES, enumName: 'ExploreCategory' })
  category: ExploreCategory;

  @ApiProperty()
  trackCount: number;

  @ApiProperty({
    type: [ImageSetDto],
    description: 'Up to 4 distinct album covers, in playlist order, for a mosaic.',
  })
  covers: ImageSetDto[];
}

export class ExploreCategoryDto {
  @ApiProperty({ enum: EXPLORE_CATEGORIES, enumName: 'ExploreCategory' })
  id: ExploreCategory;

  @ApiProperty({ type: [ExplorePlaylistDto] })
  playlists: ExplorePlaylistDto[];
}

export class ExploreDto {
  @ApiProperty({
    type: [ExploreCategoryDto],
    description:
      'Categories in display order; empty ones and playlists under 5 tracks are left out.',
  })
  categories: ExploreCategoryDto[];
}

export class ExplorePlaylistDetailDto extends ExplorePlaylistDto {
  @ApiProperty()
  durationMs: number;

  @ApiProperty({ description: 'Whether it is in your library.' })
  saved: boolean;

  @ApiProperty({ type: [TrackDto], description: 'Up to 50 public tracks.' })
  tracks: TrackDto[];
}

export class SavedPlaylistDto extends ExplorePlaylistDto {
  @ApiProperty({ format: 'date-time' })
  savedAt: string;
}

export class SavedPlaylistsDto {
  @ApiProperty({ type: [SavedPlaylistDto], description: 'Most recently saved first.' })
  items: SavedPlaylistDto[];
}
