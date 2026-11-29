'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { ListMusic } from 'lucide-react';
import Link from 'next/link';
import { useAdminReady } from './admin-gate';
import { type AdminTrack, adminTracksQuery } from '@/lib/api/admin';
import {
  type Column,
  DataTable,
  PageHeader,
  Pagination,
  SearchField,
  useTableState,
} from './table';
import { TrackStatusBadge } from './upload';
import { formatNumber } from '@/lib/format';
import { useLocale, useT } from '@/lib/i18n/i18n-provider';

/** Every track that is not deleted, in any status; edits happen in the album editor. */
export function TracksView() {
  const t = useT();
  const locale = useLocale();
  const ready = useAdminReady();
  const table = useTableState();
  const tracks = useQuery({
    ...adminTracksQuery({ q: table.q, limit: table.limit, offset: table.offset }),
    enabled: ready,
    placeholderData: keepPreviousData,
  });

  const columns: Column<AdminTrack>[] = [
    {
      header: t.admin.titleField,
      cell: (track) => <span className="font-medium">{track.title}</span>,
    },
    {
      header: t.catalog.album,
      cell: (track) => (
        <Link href={`/admin/albums/${track.album.id}`} className="rounded-md hover:underline">
          {track.album.title}
        </Link>
      ),
    },
    { header: t.catalog.artist, cell: (track) => track.artist.name, optional: true },
    { header: t.admin.subscriptions.status, cell: (track) => <TrackStatusBadge track={track} /> },
    {
      header: t.admin.dashboard.playsLabel,
      className: 'text-right tabular-nums',
      cell: (track) => formatNumber(track.playCount, locale),
      optional: true,
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={t.admin.nav.tracks} description={t.admin.tracks.description} />
      <SearchField value={table.search} onChange={table.setSearch} label={t.admin.tracks.search} />
      <DataTable
        caption={t.admin.nav.tracks}
        columns={columns}
        rows={tracks.data?.items}
        rowKey={(track) => track.id}
        loading={tracks.isFetching}
        stale={tracks.isPlaceholderData}
        error={tracks.isError}
        onRetry={() => void tracks.refetch()}
        empty={{
          icon: ListMusic,
          title: t.admin.tracks.empty,
          description: t.admin.tryAnotherSearch,
        }}
      />
      <Pagination
        label={t.admin.nav.tracks}
        total={tracks.data?.total}
        offset={table.offset}
        limit={table.limit}
        onChange={table.setOffset}
      />
    </div>
  );
}
