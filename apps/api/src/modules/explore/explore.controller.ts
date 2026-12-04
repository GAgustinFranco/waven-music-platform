import { Controller, Delete, Get, HttpCode, HttpStatus, Param, Put } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { type AuthUser } from '../auth/auth.types.js';
import { CurrentUser } from '../auth/decorators/auth.decorators.js';
import { ExploreDto, ExplorePlaylistDetailDto, SavedPlaylistsDto } from './explore.dto.js';
import { ExploreService } from './explore.service.js';

const NOT_FOUND = 'Unknown Explore playlist (`EDITORIAL_PLAYLIST_NOT_FOUND`).';

@ApiTags('catalog')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Missing or invalid access token.' })
@Controller('browse/explore')
export class ExploreController {
  constructor(private readonly explore: ExploreService) {}

  @Get()
  @ApiOkResponse({ type: ExploreDto, description: 'Curated playlists, grouped by category.' })
  overview(): Promise<ExploreDto> {
    return this.explore.overview();
  }

  @Get(':slug')
  @ApiOkResponse({ type: ExplorePlaylistDetailDto })
  @ApiNotFoundResponse({ description: NOT_FOUND })
  detail(
    @CurrentUser() user: AuthUser,
    @Param('slug') slug: string,
  ): Promise<ExplorePlaylistDetailDto> {
    return this.explore.detail(user.id, slug);
  }
}

@ApiTags('library')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Missing or invalid access token.' })
@Controller('me/saved-playlists')
export class SavedPlaylistsController {
  constructor(private readonly explore: ExploreService) {}

  @Get()
  @ApiOkResponse({ type: SavedPlaylistsDto, description: 'Explore playlists in your library.' })
  list(@CurrentUser() user: AuthUser): Promise<SavedPlaylistsDto> {
    return this.explore.listSaved(user.id);
  }

  @Put(':slug')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse({ description: 'Saved, or already saved.' })
  @ApiNotFoundResponse({ description: NOT_FOUND })
  async save(@CurrentUser() user: AuthUser, @Param('slug') slug: string): Promise<void> {
    await this.explore.save(user.id, slug);
  }

  @Delete(':slug')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse({ description: 'Removed, or was not saved.' })
  async unsave(@CurrentUser() user: AuthUser, @Param('slug') slug: string): Promise<void> {
    await this.explore.unsave(user.id, slug);
  }
}
