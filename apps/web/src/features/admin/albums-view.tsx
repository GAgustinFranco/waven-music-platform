'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Disc3, Plus } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { type FormEvent, useState } from 'react';
import { toast } from 'sonner';
import { CoverImage } from '@/components/catalog/cover-image';
import { Button } from '@/components/ui/button';
import { DialogFooter } from '@/components/ui/dialog';
import { useAdminReady } from './admin-gate';
import { type AdminAlbum, adminAlbumsQuery, adminArtistsQuery } from '@/lib/api/admin';
import { FormDialog, orNull, TextField } from './form';
import { errorMessage, useSaveAlbum } from './mutations';
import {
  type Column,
  DataTable,
  FIELD,
  formatDate,
  PageHeader,
  Pagination,
  PRIMARY_BUTTON,
  SearchField,
  useTableState,
} from './table';
import { useLocale, useT } from '@/lib/i18n/i18n-provider';

export const TITLE_MAX = 200;

/** Albums (US-17): list and create; each album opens in its editor. */
export function AlbumsView() {
  const t = useT();
  const locale = useLocale();
  const ready = useAdminReady();
  const table = useTableState();
  const albums = useQuery({
    ...adminAlbumsQuery({ q: table.q, limit: table.limit, offset: table.offset }),
    enabled: ready,
    placeholderData: keepPreviousData,
  });
  const [creating, setCreating] = useState(false);

  const columns: Column<AdminAlbum>[] = [
    {
      header: t.catalog.album,
      cell: (album) => (
        <Link
          href={`/admin/albums/${album.id}`}
          className="flex min-w-0 items-center gap-3 rounded-md hover:underline"
        >
          <CoverImage image={album.cover} sizes="40px" className="size-10 shrink-0" />
          <span className="truncate font-medium">{album.title}</span>
        </Link>
      ),
    },
    { header: t.catalog.artist, cell: (album) => album.artist.name },
    {
      header: t.admin.albums.released,
      cell: (album) => formatDate(album.releaseDate, locale),
      optional: true,
    },
    {
      header: t.admin.artists.source,
      cell: (album) => <span className="capitalize">{album.source}</span>,
      optional: true,
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={t.admin.nav.albums}
        description={t.admin.albums.description}
        actions={
          <Button className={PRIMARY_BUTTON} onClick={() => setCreating(true)}>
            <Plus aria-hidden="true" />
            {t.admin.albums.new}
          </Button>
        }
      />
      <SearchField value={table.search} onChange={table.setSearch} label={t.admin.albums.search} />
      <DataTable
        caption={t.admin.nav.albums}
        columns={columns}
        rows={albums.data?.items}
        rowKey={(album) => album.id}
        loading={albums.isFetching}
        stale={albums.isPlaceholderData}
        error={albums.isError}
        onRetry={() => void albums.refetch()}
        empty={{ icon: Disc3, title: t.admin.albums.empty, description: t.admin.createOne }}
      />
      <Pagination
        label={t.admin.nav.albums}
        total={albums.data?.total}
        offset={table.offset}
        limit={table.limit}
        onChange={table.setOffset}
      />
      <FormDialog
        open={creating}
        onOpenChange={setCreating}
        title={t.admin.albums.new}
        description={t.admin.albums.newDescription}
      >
        <CreateAlbumForm onCancel={() => setCreating(false)} />
      </FormDialog>
    </div>
  );
}

function CreateAlbumForm({ onCancel }: { onCancel: () => void }) {
  const t = useT();
  const router = useRouter();
  const [artistSearch, setArtistSearch] = useState('');
  const [artistId, setArtistId] = useState('');
  const [title, setTitle] = useState('');
  const [releaseDate, setReleaseDate] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const artists = useQuery({
    ...adminArtistsQuery({ q: artistSearch.trim(), limit: 50, offset: 0 }),
    placeholderData: keepPreviousData,
  });
  const save = useSaveAlbum();
  const artistError = artistId ? null : t.admin.albums.artistRequired;
  const titleError = title.trim() ? null : t.admin.titleRequired;

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    setSubmitted(true);
    if (artistError || titleError) {
      return;
    }
    save.mutate(
      { body: { artistId, title: title.trim(), releaseDate: orNull(releaseDate) } },
      {
        onSuccess: (album) => {
          toast.success(t.admin.albums.created);
          router.push(`/admin/albums/${album.id}`);
        },
        onError: (error) => toast.error(errorMessage(error, t.admin.albums.createError)),
      },
    );
  };

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-2" noValidate>
      <fieldset className="flex flex-col gap-1.5">
        <legend className="mb-1.5 text-sm font-medium">{t.catalog.artist}</legend>
        <SearchField
          value={artistSearch}
          onChange={setArtistSearch}
          label={t.admin.albums.findArtist}
        />
        <label htmlFor="album-artist" className="sr-only">
          {t.catalog.artist}
        </label>
        <select
          id="album-artist"
          value={artistId}
          onChange={(event) => setArtistId(event.target.value)}
          aria-invalid={submitted && artistError ? true : undefined}
          aria-describedby="album-artist-hint"
          className={FIELD}
        >
          <option value="">
            {artists.data && artists.data.items.length === 0
              ? t.admin.albums.noArtistMatch
              : t.admin.albums.chooseArtist}
          </option>
          {artists.data?.items.map((artist) => (
            <option key={artist.id} value={artist.id}>
              {artist.name}
            </option>
          ))}
        </select>
        <p
          id="album-artist-hint"
          className={
            submitted && artistError
              ? 'text-danger min-h-5 text-xs'
              : 'text-muted-foreground min-h-5 text-xs'
          }
        >
          {submitted && artistError ? artistError : t.admin.albums.artistHint}
        </p>
      </fieldset>
      <TextField
        label={t.admin.titleField}
        value={title}
        onChange={setTitle}
        maxLength={TITLE_MAX}
        required
        error={submitted ? titleError : null}
      />
      <TextField
        label={t.admin.albums.releaseDate}
        type="date"
        value={releaseDate}
        onChange={setReleaseDate}
      />
      <DialogFooter>
        <Button type="button" variant="ghost" onClick={onCancel}>
          {t.common.cancel}
        </Button>
        <Button type="submit" disabled={save.isPending} className={PRIMARY_BUTTON}>
          {save.isPending ? t.admin.creating : t.admin.albums.create}
        </Button>
      </DialogFooter>
    </form>
  );
}
