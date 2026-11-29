'use client';

import { ExternalLink, Info, Pause, Play } from 'lucide-react';
import { PrefetchLink } from './prefetch-link';
import { type CSSProperties, type ReactNode, type Ref, useState } from 'react';
import { cn } from 'cn';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Skeleton } from '@/components/ui/skeleton';
import { LikeButton, TrackMenu } from '@/features/library/track-actions';
import type { Track } from '@/lib/api/catalog';
import { describeDuration, formatDuration } from '@/lib/format';
import { selectCurrentTrack, usePlayerStore } from '@/stores/player.store';
import { CoverImage } from './cover-image';
import { PlayingBars } from './playing-bars';
import { useT } from '@/lib/i18n/i18n-provider';

interface TrackRowProps {
  track: Track;
  /** Shown in the first column: the album track number or the list position. */
  position: number;
  /** Small cover next to the title (lists that mix albums). */
  showCover?: boolean;
  /** Album column, from 1024 px up. */
  showAlbum?: boolean;
  /** Hidden on album pages, where every track shares the artist in the header. */
  showArtist?: boolean;
  /** Plays this list from this track; without it the row has no play button. */
  onPlay?: () => void;
  /** Heart state; the heart is hidden while it is unknown. */
  liked?: boolean;
  /** A deleted or unplayable track kept in a playlist (SPEC §6.7). */
  unavailable?: boolean;
  /** Extra items for the row's menu, e.g. "Remove from this playlist". */
  menuItems?: ReactNode;
  /** Drag handle of reorderable lists, shown after the duration. */
  handle?: ReactNode;
  ref?: Ref<HTMLLIElement>;
  style?: CSSProperties;
  className?: string;
  dragging?: boolean;
}

const GRID = 'grid grid-cols-[--spacing(8)_minmax(0,1fr)_auto_auto] items-center gap-3 lg:gap-4';
const GRID_WITH_ALBUM = 'lg:grid-cols-[--spacing(8)_minmax(0,4fr)_minmax(0,3fr)_auto_auto]';

export function TrackRow({
  track,
  position,
  showCover = false,
  showAlbum = false,
  showArtist = true,
  onPlay,
  liked,
  unavailable = false,
  menuItems,
  handle,
  ref,
  style,
  className,
  dragging = false,
}: TrackRowProps) {
  const t = useT();
  const isCurrent = usePlayerStore((state) => selectCurrentTrack(state)?.id === track.id);
  const isPlaying = usePlayerStore((state) => state.isPlaying) && isCurrent;
  const [menuOpen, setMenuOpen] = useState(false);
  const playable = onPlay !== undefined && !unavailable;

  return (
    <li
      ref={ref}
      style={style}
      aria-current={isCurrent ? 'true' : undefined}
      onContextMenu={(event) => {
        event.preventDefault();
        setMenuOpen(true);
      }}
      className={cn(
        `group/row ${GRID} ${showAlbum ? GRID_WITH_ALBUM : ''} hover:bg-surface-2 ease-standard relative rounded-sm px-2 py-2 transition-colors duration-150 sm:px-4`,
        dragging && 'bg-elevated z-10 shadow-lg',
        className,
      )}
    >
      <div className="relative flex h-8 items-center justify-end">
        <span
          className={cn(
            'font-mono text-sm tabular-nums',
            isCurrent ? 'text-brand' : 'text-muted-foreground',
            playable &&
              'group-hover/row:invisible group-has-[[data-play]:focus-visible]/row:invisible [@media(hover:none)]:invisible',
          )}
        >
          {isPlaying ? <PlayingBars /> : position}
        </span>
        {playable ? (
          <TrackPlayButton
            title={track.title}
            isCurrent={isCurrent}
            isPlaying={isPlaying}
            onPlay={onPlay}
          />
        ) : null}
      </div>

      <div className="flex min-w-0 items-center gap-3">
        {showCover ? (
          <CoverImage
            image={track.album.cover}
            sizes="40px"
            className={cn('size-10 shrink-0', unavailable && 'opacity-50')}
          />
        ) : null}
        <div className="min-w-0">
          <p
            className={cn(
              'truncate text-base font-medium',
              isCurrent && 'text-brand',
              unavailable && 'text-muted-foreground line-through',
            )}
          >
            {track.title}
          </p>
          {unavailable ? (
            <p className="text-muted-foreground text-xs">{t.track.unavailable}</p>
          ) : null}
          {showArtist && !unavailable ? (
            <PrefetchLink
              href={`/artists/${track.artist.id}`}
              className="text-muted-foreground hover:text-foreground block truncate rounded-sm py-0.5 text-sm hover:underline"
            >
              {track.artist.name}
            </PrefetchLink>
          ) : null}
        </div>
      </div>

      {showAlbum ? (
        <PrefetchLink
          href={`/albums/${track.album.id}`}
          className="text-muted-foreground hover:text-foreground hidden truncate rounded-sm py-0.5 text-sm hover:underline lg:block"
        >
          {track.album.title}
        </PrefetchLink>
      ) : null}

      <div className="flex items-center">
        {liked !== undefined && !unavailable ? <LikeButton track={track} liked={liked} /> : null}
        <TrackDetails track={track} />
        <TrackMenu track={track} open={menuOpen} onOpenChange={setMenuOpen}>
          {menuItems}
        </TrackMenu>
      </div>

      <div className="flex items-center gap-1">
        <span className="text-muted-foreground min-w-[5ch] text-right font-mono text-sm tabular-nums">
          <span aria-hidden="true">{formatDuration(track.durationMs)}</span>
          <span className="sr-only">{describeDuration(track.durationMs, t)}</span>
        </span>
        {handle}
      </div>
    </li>
  );
}

function TrackPlayButton({
  title,
  isCurrent,
  isPlaying,
  onPlay,
}: {
  title: string;
  isCurrent: boolean;
  isPlaying: boolean;
  onPlay: () => void;
}) {
  const t = useT();
  const togglePlay = usePlayerStore((state) => state.togglePlay);
  const Icon = isPlaying ? Pause : Play;
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      data-play=""
      aria-label={isPlaying ? t.player.pauseItem(title) : t.player.playItem(title)}
      onClick={isCurrent ? togglePlay : onPlay}
      className="absolute inset-y-0 right-0 my-auto opacity-0 group-hover/row:opacity-100 hover:bg-transparent focus-visible:opacity-100 [@media(hover:none)]:opacity-100"
    >
      <Icon aria-hidden="true" className="size-4 fill-current" />
    </Button>
  );
}

/** License and attribution, which Creative Commons tracks must show (SPEC §7). */
function TrackDetails({ track }: { track: Track }) {
  const t = useT();
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="text-muted-foreground hover:text-foreground"
          aria-label={t.track.details(track.title)}
        >
          <Info aria-hidden="true" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="flex flex-col gap-3">
        <p className="font-medium">{track.title}</p>
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
          <dt className="text-muted-foreground">{t.track.artist}</dt>
          <dd>{track.artist.name}</dd>
          <dt className="text-muted-foreground">{t.track.album}</dt>
          <dd>{track.album.title}</dd>
          <dt className="text-muted-foreground">{t.track.license}</dt>
          <dd>{track.license ?? t.track.notSpecified}</dd>
        </dl>
        {track.attributionUrl ? (
          <a
            href={track.attributionUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-brand hover:text-brand-hover inline-flex items-center gap-1 self-start rounded-sm underline-offset-4 hover:underline"
          >
            {t.track.viewAttribution}
            <ExternalLink aria-hidden="true" className="size-3.5" />
            <span className="sr-only">{t.common.newTab}</span>
          </a>
        ) : null}
      </PopoverContent>
    </Popover>
  );
}

export function TrackList({ children, label }: { children: ReactNode; label: string }) {
  return (
    <ol aria-label={label} className="flex flex-col">
      {children}
    </ol>
  );
}

export function TrackListSkeleton({
  count = 5,
  shimmer = false,
}: {
  count?: number;
  /** Sweeping light instead of the pulse (see `Skeleton`). */
  shimmer?: boolean;
}) {
  return (
    <div aria-hidden="true" className="flex flex-col">
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className={`${GRID} px-2 py-2 sm:px-4`}>
          <Skeleton shimmer={shimmer} className="h-4 w-4 justify-self-end" />
          <div className="flex flex-col gap-2">
            <Skeleton shimmer={shimmer} className="h-4 w-2/5" />
            <Skeleton shimmer={shimmer} className="h-3 w-1/4" />
          </div>
          <span />
          <Skeleton shimmer={shimmer} className="h-4 w-10" />
        </div>
      ))}
    </div>
  );
}
