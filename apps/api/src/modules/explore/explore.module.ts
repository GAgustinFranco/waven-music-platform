import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CatalogModule } from '../catalog/catalog.module.js';
import { ExploreController, SavedPlaylistsController } from './explore.controller.js';
import { ExploreService } from './explore.service.js';
import { SavedPlaylist } from './saved-playlist.entity.js';

@Module({
  imports: [TypeOrmModule.forFeature([SavedPlaylist]), CatalogModule],
  controllers: [ExploreController, SavedPlaylistsController],
  providers: [ExploreService],
})
export class ExploreModule {}
