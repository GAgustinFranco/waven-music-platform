'use client';

import { useRouter } from 'next/navigation';
import { type FormEvent, useId, useState } from 'react';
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
import type { PlaylistDetail } from '@/lib/api/library';
import { useDeletePlaylist, useUpdatePlaylist } from './mutations';
import { useT } from '@/lib/i18n/i18n-provider';
import { playlistDisplayName } from './playlist-name';

const NAME_MAX = 100;
const DESCRIPTION_MAX = 300;
const FIELD =
  'bg-surface-2 border-input text-foreground placeholder:text-muted-foreground w-full rounded-md border px-3 py-2 text-sm';

interface DialogProps {
  playlist: PlaylistDetail;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Rename and describe (US-11). Mounted only while open, so it starts from the saved values. */
export function EditPlaylistDialog({ playlist, open, onOpenChange }: DialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        {open ? <EditPlaylistForm playlist={playlist} onDone={() => onOpenChange(false)} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function EditPlaylistForm({ playlist, onDone }: { playlist: PlaylistDetail; onDone: () => void }) {
  const t = useT();
  const id = useId();
  const [name, setName] = useState(playlistDisplayName(playlist.name, t));
  const [description, setDescription] = useState(playlist.description ?? '');
  const update = useUpdatePlaylist(playlist.id);
  const trimmed = name.trim();

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!trimmed) {
      return;
    }
    update.mutate(
      { name: trimmed, description: description.trim() || null },
      {
        onSuccess: () => {
          toast.success(t.library.saved);
          onDone();
        },
      },
    );
  };

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
      <DialogTitle>{t.library.editDetails}</DialogTitle>
      <DialogDescription>{t.library.privateNote}</DialogDescription>
      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${id}-name`} className="text-sm font-medium">
          {t.library.name}
        </label>
        <input
          id={`${id}-name`}
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={NAME_MAX}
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
      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${id}-description`} className="text-sm font-medium">
          {t.library.description}{' '}
          <span className="text-muted-foreground font-normal">{t.common.optional}</span>
        </label>
        <textarea
          id={`${id}-description`}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          maxLength={DESCRIPTION_MAX}
          rows={3}
          className={`${FIELD} resize-none`}
        />
      </div>
      {update.isError ? (
        <p role="alert" className="text-danger text-sm">
          {t.library.saveError}
        </p>
      ) : null}
      <DialogFooter>
        <DialogClose asChild>
          <Button type="button" variant="ghost">
            {t.common.cancel}
          </Button>
        </DialogClose>
        <Button
          type="submit"
          disabled={!trimmed || update.isPending}
          className="bg-brand text-primary-foreground hover:bg-brand-hover"
        >
          {update.isPending ? t.common.saving : t.common.save}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function DeletePlaylistDialog({ playlist, open, onOpenChange }: DialogProps) {
  const t = useT();
  const remove = useDeletePlaylist(playlist.id);
  const router = useRouter();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent role="alertdialog">
        <DialogTitle>{t.library.deleteTitle(playlistDisplayName(playlist.name, t))}</DialogTitle>
        <DialogDescription>{t.library.deleteDescription}</DialogDescription>
        {remove.isError ? (
          <p role="alert" className="text-danger text-sm">
            {t.library.deleteError}
          </p>
        ) : null}
        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="ghost">
              {t.common.cancel}
            </Button>
          </DialogClose>
          <Button
            type="button"
            variant="destructive"
            disabled={remove.isPending}
            onClick={() =>
              remove.mutate(undefined, {
                onSuccess: () => {
                  toast.success(t.library.deleted(playlistDisplayName(playlist.name, t)));
                  router.push('/library');
                },
              })
            }
          >
            {remove.isPending ? t.common.deleting : t.common.delete}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
