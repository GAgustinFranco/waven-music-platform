'use client';

import { useQuery } from '@tanstack/react-query';
import { Heart, ListMusic, MoreHorizontal, Plus } from 'lucide-react';
import { m, useReducedMotion } from 'motion/react';
import { type ReactNode, useState } from 'react';
import { cn } from 'cn';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useSessionReady } from '@/features/auth/use-session-ready';
import type { Track } from '@/lib/api/catalog';
import { DURATION, EASE_STANDARD } from '@/lib/motion';
import { myPlaylistsQuery } from '@/lib/api/library';
import { useLibrary } from './library-provider';
import { useAddToPlaylist, useToggleFavorite } from './mutations';
import { useT } from '@/lib/i18n/i18n-provider';
import { playlistDisplayName } from './playlist-name';

/** Sparks thrown out of the heart when a song is liked: six directions, 60° apart. */
const SPARKS = Array.from({ length: 6 }, (_, index) => {
  const angle = (index * Math.PI) / 3 - Math.PI / 2;
  return { x: Math.round(Math.cos(angle) * 14), y: Math.round(Math.sin(angle) * 14) };
});

export function LikeButton({ track, liked }: { track: Track; liked: boolean }) {
  const t = useT();
  const toggle = useToggleFavorite();
  const reduceMotion = useReducedMotion();
  // Bumped by each click that likes the song; remounting the burst replays it.
  const [burst, setBurst] = useState(0);
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      aria-pressed={liked}
      aria-label={liked ? t.library.unlike(track.title) : t.library.like(track.title)}
      onClick={() => {
        if (!liked) {
          setBurst((count) => count + 1);
        }
        toggle.mutate(
          { trackId: track.id, liked: !liked },
          {
            onError: () => toast.error(t.library.likeError),
          },
        );
      }}
      className={cn(
        'relative',
        liked ? 'text-brand hover:text-brand-hover' : 'text-muted-foreground hover:text-foreground',
      )}
    >
      {/* A short pop when a song is liked; skipped on mount and under reduced motion. */}
      <m.span
        className="flex"
        initial={false}
        animate={liked ? { scale: [1, 1.3, 1] } : { scale: 1 }}
        transition={{ duration: DURATION.panel }}
      >
        <Heart aria-hidden="true" className={cn(liked && 'fill-current')} />
      </m.span>
      {burst > 0 && liked && !reduceMotion ? <HeartBurst key={burst} /> : null}
    </Button>
  );
}

/** A ring and six sparks that fly out once, behind the heart; purely decorative. */
function HeartBurst() {
  const transition = { duration: DURATION.panel * 2, ease: EASE_STANDARD };
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 grid place-items-center"
    >
      <m.span
        className="border-brand col-start-1 row-start-1 size-5 rounded-full border-2"
        initial={{ scale: 0.3, opacity: 0.9 }}
        animate={{ scale: 1.7, opacity: 0 }}
        transition={transition}
      />
      {SPARKS.map((spark) => (
        <m.span
          key={`${spark.x}:${spark.y}`}
          className="bg-brand col-start-1 row-start-1 size-1 rounded-full"
          initial={{ x: 0, y: 0, scale: 1, opacity: 1 }}
          animate={{ x: spark.x, y: spark.y, scale: 0.4, opacity: 0 }}
          transition={transition}
        />
      ))}
    </span>
  );
}

interface TrackMenuProps {
  track: Track;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Extra items for this list, e.g. "Remove from this playlist". */
  children?: ReactNode;
}

/** The "…" menu of a track row; right-clicking the row opens it too. */
export function TrackMenu({ track, open, onOpenChange, children }: TrackMenuProps) {
  const t = useT();
  return (
    <DropdownMenu open={open} onOpenChange={onOpenChange}>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={t.common.moreOptionsFor(track.title)}
          className="text-muted-foreground hover:text-foreground"
        >
          <MoreHorizontal aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>
            <Plus aria-hidden="true" />
            {t.library.addToPlaylist}
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent className="w-56">
            {open ? <PlaylistChoices track={track} /> : null}
          </DropdownMenuSubContent>
        </DropdownMenuSub>
        {children ? (
          <>
            <DropdownMenuSeparator />
            {children}
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function PlaylistChoices({ track }: { track: Track }) {
  const t = useT();
  const ready = useSessionReady();
  const { data, isPending, isError } = useQuery({ ...myPlaylistsQuery(), enabled: ready });
  const add = useAddToPlaylist();
  const { createPlaylist } = useLibrary();

  return (
    <>
      <DropdownMenuItem onSelect={() => createPlaylist({ trackIds: [track.id], navigate: false })}>
        <Plus aria-hidden="true" />
        {t.library.newPlaylist}
      </DropdownMenuItem>
      <DropdownMenuSeparator />
      {isPending ? (
        <DropdownMenuItem disabled>{t.library.loadingPlaylists}</DropdownMenuItem>
      ) : null}
      {isError ? (
        <DropdownMenuItem disabled>{t.library.loadPlaylistsError}</DropdownMenuItem>
      ) : null}
      {data?.items.length === 0 ? (
        <DropdownMenuItem disabled>{t.library.noPlaylists}</DropdownMenuItem>
      ) : null}
      {data?.items.map((playlist) => (
        <DropdownMenuItem
          key={playlist.id}
          onSelect={() =>
            add.mutate(
              { playlistId: playlist.id, trackIds: [track.id] },
              {
                onSuccess: () =>
                  toast.success(t.library.added(playlistDisplayName(playlist.name, t))),
                onError: () =>
                  toast.error(t.library.addError(playlistDisplayName(playlist.name, t))),
              },
            )
          }
        >
          <ListMusic aria-hidden="true" />
          <span className="truncate">{playlistDisplayName(playlist.name, t)}</span>
        </DropdownMenuItem>
      ))}
    </>
  );
}
