import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';
import { ArtistRefDto } from '../catalog/dto/catalog.dto.js';

export const MAX_STATS_DAYS = 90;

export class AdminStatsQueryDto {
  @ApiPropertyOptional({ type: 'integer', minimum: 1, maximum: MAX_STATS_DAYS, default: 14 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(MAX_STATS_DAYS)
  days = 14;
}

export class UserStatsDto {
  @ApiProperty()
  total: number;

  @ApiProperty()
  admins: number;

  @ApiProperty({ description: 'Users with an effective Premium plan (business rule 1).' })
  premium: number;

  @ApiProperty({ description: 'Signed up in the last 7 days.' })
  newLast7Days: number;
}

export class TrackStatsDto {
  @ApiProperty({ description: 'Tracks that are not deleted, in any status.' })
  total: number;

  @ApiProperty()
  pending: number;

  @ApiProperty()
  processing: number;

  @ApiProperty()
  ready: number;

  @ApiProperty()
  failed: number;
}

export class DailyPlaysDto {
  @ApiProperty({ format: 'date', description: 'UTC day.' })
  date: string;

  @ApiProperty()
  plays: number;
}

export class TopTrackDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty()
  title: string;

  @ApiProperty({ type: ArtistRefDto })
  artist: ArtistRefDto;

  @ApiProperty()
  playCount: number;
}

export class AdminStatsDto {
  @ApiProperty({ type: UserStatsDto })
  users: UserStatsDto;

  @ApiProperty({ type: TrackStatsDto })
  tracks: TrackStatsDto;

  @ApiProperty({
    type: [DailyPlaysDto],
    description: 'One entry per day, oldest first, zeros included.',
  })
  playsPerDay: DailyPlaysDto[];

  @ApiProperty({ type: [TopTrackDto], description: 'Up to 5, by all-time play count.' })
  topTracks: TopTrackDto[];
}

export const MAX_TREND_MONTHS = 24;

export class AdminTrendsQueryDto {
  @ApiPropertyOptional({ type: 'integer', minimum: 1, maximum: MAX_TREND_MONTHS, default: 12 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(MAX_TREND_MONTHS)
  months = 12;
}

export class MonthlyTrendDto {
  @ApiProperty({ example: '2026-11', description: 'UTC month, `YYYY-MM`.' })
  month: string;

  @ApiProperty({ description: 'Users who signed up in the month.' })
  signUps: number;

  @ApiProperty({
    description: 'Subscriptions started in the month that got past `pending` (any later status).',
  })
  subscriptions: number;

  @ApiProperty({ description: 'Plays recorded in the month.' })
  plays: number;
}

export class AdminTrendsDto {
  @ApiProperty({
    type: [MonthlyTrendDto],
    description:
      'One entry per month, oldest first, ending with the current month, zeros included.',
  })
  months: MonthlyTrendDto[];
}
