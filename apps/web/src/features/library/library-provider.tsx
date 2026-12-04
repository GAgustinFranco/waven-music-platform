'use client';

import { useQueryClient } from '@tanstack/react-query';
import { Gem } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  createContext,
  type FormEvent,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useState,
} from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from '@/components/ui/dialog';
import { myPlaylistsQuery } from '@/lib/api/library';
import { ApiError } from '@/lib/api/queries';
import { listenToLibraryChanges } from './library-sync';
import { useCreatePlaylist } from './mutations';
import { useT } from '@/lib/i18n/i18n-provider';
import { playlistDisplayName } from './playlist-name';

const PLAYLIST_NAME_MAX = 100;
const FIELD =
  'bg-surface-2 border-input text-foreground placeholder:text-muted-foreground w-full rounded-md border px-3 py-2 text-sm';

interface CreateOptions {
  /** Tracks for the new playlist ("Add to playlist → New playlist"). */
  trackIds?: string[];
  /** Opens the new playlist; otherwise only announces it. */
  navigate?: boolean;
}

interface LibraryContextValue {
  createPlaylist: (options?: CreateOptions) => void;
  creating: boolean;
}

const LibraryContext = createContext<LibraryContextValue | null>(null);

export function useLibrary(): LibraryContextValue {
  const value = useContext(LibraryContext);
  if (!value) {
    throw new Error('useLibrary must be used inside <LibraryProvider>');
  }
  return value;
}

/**
 * Library actions shared by the sidebar, the library page and the track menus:
 * creating a playlist (named first in a dialog, with the upgrade prompt when the
 * plan's limit is hit, US-16) and refetching what other tabs changed.
 */
export function LibraryProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const create = useCreatePlaylist();
  // What the open "Create playlist" dialog will create; null while it is closed.
  const [pending, setPending] = useState<CreateOptions | null>(null);
  const [limitReached, setLimitReached] = useState(false);

  useEffect(() => listenToLibraryChanges(queryClient), [queryClient]);

  const createPlaylist = useCallback((options: CreateOptions = {}) => {
    setPending(options);
  }, []);

  const value = useMemo(
    () => ({ createPlaylist, creating: create.isPending }),
    [createPlaylist, create.isPending],
  );

  return (
    <LibraryContext value={value}>
      {children}
      <CreatePlaylistDialog
        create={create}
        options={pending}
        onClose={() => setPending(null)}
        onLimitReached={() => {
          setPending(null);
          setLimitReached(true);
        }}
      />
      <UpgradeDialog open={limitReached} onOpenChange={setLimitReached} />
    </LibraryContext>
  );
}

function UpgradeDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useT();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <Gem aria-hidden="true" className="text-brand size-8" />
        <DialogTitle>{t.library.limitTitle}</DialogTitle>
        <DialogDescription>{t.library.limitDescription}</DialogDescription>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="ghost">{t.common.notNow}</Button>
          </DialogClose>
          <Button asChild className="bg-brand text-primary-foreground hover:bg-brand-hover">
            <Link href="/premium" onClick={() => onOpenChange(false)}>
              {t.library.seePremium}
            </Link>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

type CreateMutation = ReturnType<typeof useCreatePlaylist>;

/**
 * Names the playlist before it exists. The field starts with the next default
 * name, selected, so Enter keeps it and typing replaces it.
 */
function CreatePlaylistDialog({
  create,
  options,
  onClose,
  onLimitReached,
}: {
  create: CreateMutation;
  options: CreateOptions | null;
  onClose: () => void;
  onLimitReached: () => void;
}) {
  return (
    <Dialog
      open={options !== null}
      onOpenChange={(open) => {
        if (!open && !create.isPending) {
          onClose();
        }
      }}
    >
      <DialogContent>
        {/* Mounted only while open, so each opening starts from a fresh name. */}
        {options ? (
          <CreatePlaylistForm
            create={create}
            options={options}
            onDone={onClose}
            onLimitReached={onLimitReached}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function CreatePlaylistForm({
  create,
  options: { trackIds, navigate = true },
  onDone,
  onLimitReached,
}: {
  create: CreateMutation;
  options: CreateOptions;
  onDone: () => void;
  onLimitReached: () => void;
}) {
  const t = useT();
  const id = useId();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [name, setName] = useState(() => {
    const owned = queryClient.getQueryData(myPlaylistsQuery().queryKey)?.total ?? 0;
    return t.library.defaultName(owned + 1);
  });
  const [failed, setFailed] = useState(false);
  const trimmed = name.trim();
  const count = trackIds?.length ?? 0;

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!trimmed || create.isPending) {
      return;
    }
    setFailed(false);
    create.mutate(
      { name: trimmed, trackIds },
      {
        onSuccess: (playlist) => {
          onDone();
          toast.success(t.library.created(playlistDisplayName(playlist.name, t)));
          if (navigate) {
            router.push(`/playlists/${playlist.id}`);
          }
        },
        onError: (error) => {
          if (error instanceof ApiError && error.code === 'PLAN_LIMIT_REACHED') {
            onLimitReached();
          } else {
            setFailed(true);
          }
        },
      },
    );
  };

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
      <DialogTitle>{t.library.createTitle}</DialogTitle>
      <DialogDescription>
        {count > 0 ? t.library.createWithTracks(count) : t.library.createDescription}
      </DialogDescription>
      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${id}-name`} className="text-sm font-medium">
          {t.library.name}
        </label>
        <input
          id={`${id}-name`}
          value={name}
          onChange={(event) => setName(event.target.value)}
          onFocus={(event) => event.currentTarget.select()}
          maxLength={PLAYLIST_NAME_MAX}
          autoComplete="off"
          required
          aria-invalid={trimmed ? undefined : true}
          aria-describedby={trimmed ? undefined : `${id}-name-error`}
          className={FIELD}
        />
        {trimmed ? null : (
          <p id={`${id}-name-error`} className="text-danger text-sm">
            {t.library.nameRequired}
          </p>
        )}
      </div>
      {failed ? (
        <p role="alert" className="text-danger text-sm">
          {t.library.createError}
        </p>
      ) : null}
      <DialogFooter>
        <DialogClose asChild>
          <Button type="button" variant="ghost" disabled={create.isPending}>
            {t.common.cancel}
          </Button>
        </DialogClose>
        <Button
          type="submit"
          disabled={!trimmed || create.isPending}
          className="bg-brand text-primary-foreground hover:bg-brand-hover"
        >
          {create.isPending ? t.library.creating : t.library.create}
        </Button>
      </DialogFooter>
    </form>
  );
}
