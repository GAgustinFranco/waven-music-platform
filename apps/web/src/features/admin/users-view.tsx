'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { CreditCard, Users } from 'lucide-react';
import { useState } from 'react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useAdminReady } from './admin-gate';
import {
  type AdminSubscription,
  adminSubscriptionsQuery,
  type AdminUser,
  adminUsersQuery,
  type Role,
  type SubscriptionStatus,
} from '@/lib/api/admin';
import { meQuery } from '@/lib/api/queries';
import { initialsOf } from '@/lib/format';
import { useChangeRole } from './mutations';
import {
  Badge,
  type Column,
  DataTable,
  formatDate,
  PageHeader,
  Pagination,
  SearchField,
  SelectField,
  useTableState,
} from './table';
import { numberFormat } from '@/lib/format';
import { useLocale, useT } from '@/lib/i18n/i18n-provider';
import type { Locale } from '@/lib/i18n/locale';

const ROLES = ['user', 'admin'] as const satisfies readonly Role[];
const STATUSES = [
  'pending',
  'authorized',
  'paused',
  'cancelled',
] as const satisfies readonly SubscriptionStatus[];

/** Users (US-18): search, filter by role and change roles. */
export function UsersView() {
  const t = useT();
  const locale = useLocale();
  const ready = useAdminReady();
  const roleFilters = [
    { value: '' as const, label: t.admin.users.allRoles },
    ...ROLES.map((value) => ({ value, label: t.admin.users.rolesPlural[value] })),
  ];
  const roleOptions = ROLES.map((value) => ({ value, label: t.admin.users.roles[value] }));
  const table = useTableState();
  const [role, setRole] = useState<Role | ''>('');
  const me = useQuery({ ...meQuery(), enabled: ready });
  const users = useQuery({
    ...adminUsersQuery({
      q: table.q,
      role: role || undefined,
      limit: table.limit,
      offset: table.offset,
    }),
    enabled: ready,
    placeholderData: keepPreviousData,
  });
  const changeRole = useChangeRole();

  const columns: Column<AdminUser>[] = [
    {
      header: t.admin.users.user,
      cell: (user) => (
        <div className="flex min-w-0 items-center gap-3">
          <Avatar className="size-8">
            {user.avatarUrl ? (
              <AvatarImage src={user.avatarUrl} alt="" referrerPolicy="no-referrer" />
            ) : null}
            <AvatarFallback>{initialsOf(user.displayName)}</AvatarFallback>
          </Avatar>
          <div className="flex min-w-0 flex-col">
            <span className="truncate font-medium">{user.displayName}</span>
            <span className="text-muted-foreground truncate text-xs">{user.email}</span>
          </div>
        </div>
      ),
    },
    {
      header: t.admin.users.joined,
      cell: (user) => formatDate(user.createdAt, locale),
      optional: true,
    },
    {
      header: t.admin.users.role,
      className: 'w-36',
      cell: (user) => {
        const self = user.id === me.data?.id;
        const busy = changeRole.isPending && changeRole.variables.id === user.id;
        return (
          <SelectField
            label={
              self
                ? t.admin.users.roleOfSelf(user.displayName)
                : t.admin.users.roleOf(user.displayName)
            }
            value={user.role}
            options={roleOptions}
            disabled={self || busy}
            onChange={(next) => changeRole.mutate({ id: user.id, role: next })}
          />
        );
      },
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={t.admin.nav.users} description={t.admin.users.description} />
      <div className="flex flex-wrap gap-3">
        <SearchField
          value={table.search}
          onChange={table.setSearch}
          label={t.admin.searchNameEmail}
        />
        <SelectField
          label={t.admin.users.filterRole}
          value={role}
          options={roleFilters}
          onChange={(next) => {
            setRole(next);
            table.setOffset(0);
          }}
          className="w-40"
        />
      </div>
      <p className="text-muted-foreground text-sm">{t.admin.users.roleNote}</p>
      <DataTable
        caption={t.admin.nav.users}
        columns={columns}
        rows={users.data?.items}
        rowKey={(user) => user.id}
        loading={users.isFetching}
        stale={users.isPlaceholderData}
        error={users.isError}
        onRetry={() => void users.refetch()}
        empty={{ icon: Users, title: t.admin.users.empty, description: t.admin.tryAnotherSearch }}
      />
      <Pagination
        label={t.admin.nav.users}
        total={users.data?.total}
        offset={table.offset}
        limit={table.limit}
        onChange={table.setOffset}
      />
    </div>
  );
}

const STATUS_TONE = {
  pending: 'warning',
  authorized: 'success',
  paused: 'neutral',
  cancelled: 'danger',
} as const satisfies Record<SubscriptionStatus, string>;

const formatMoney = (amount: number, currency: string, locale: Locale) =>
  numberFormat(locale, { style: 'currency', currency }).format(amount);

/** Subscriptions (US-18), filterable by status. Payments arrive with billing (phase 9). */
export function SubscriptionsView() {
  const t = useT();
  const locale = useLocale();
  const ready = useAdminReady();
  const statusFilters = [
    { value: '' as const, label: t.admin.subscriptions.allStatuses },
    ...STATUSES.map((value) => ({ value, label: t.admin.subscriptions.statuses[value] })),
  ];
  const table = useTableState();
  const [status, setStatus] = useState<SubscriptionStatus | ''>('');
  const subscriptions = useQuery({
    ...adminSubscriptionsQuery({
      q: table.q,
      status: status || undefined,
      limit: table.limit,
      offset: table.offset,
    }),
    enabled: ready,
    placeholderData: keepPreviousData,
  });

  const columns: Column<AdminSubscription>[] = [
    {
      header: t.admin.users.user,
      cell: (row) => (
        <div className="flex min-w-0 flex-col">
          <span className="truncate font-medium">{row.user.displayName}</span>
          <span className="text-muted-foreground truncate text-xs">{row.user.email}</span>
        </div>
      ),
    },
    {
      header: t.admin.subscriptions.status,
      cell: (row) => (
        <Badge tone={STATUS_TONE[row.status]}>{t.admin.subscriptions.statuses[row.status]}</Badge>
      ),
    },
    {
      header: t.admin.subscriptions.amount,
      cell: (row) => (
        <span className="tabular-nums">{formatMoney(row.amount, row.currency, locale)}</span>
      ),
      optional: true,
    },
    {
      header: t.admin.subscriptions.mode,
      cell: (row) => t.admin.subscriptions.modes[row.mode],
      optional: true,
    },
    {
      header: t.billing.paidUntil,
      cell: (row) => formatDate(row.currentPeriodEnd, locale),
      optional: true,
    },
    { header: t.admin.created, cell: (row) => formatDate(row.createdAt, locale), optional: true },
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={t.admin.nav.subscriptions}
        description={t.admin.subscriptions.description}
      />
      <div className="flex flex-wrap gap-3">
        <SearchField
          value={table.search}
          onChange={table.setSearch}
          label={t.admin.searchNameEmail}
        />
        <SelectField
          label={t.admin.subscriptions.filterStatus}
          value={status}
          options={statusFilters}
          onChange={(next) => {
            setStatus(next);
            table.setOffset(0);
          }}
          className="w-44"
        />
      </div>
      <DataTable
        caption={t.admin.nav.subscriptions}
        columns={columns}
        rows={subscriptions.data?.items}
        rowKey={(row) => row.id}
        loading={subscriptions.isFetching}
        stale={subscriptions.isPlaceholderData}
        error={subscriptions.isError}
        onRetry={() => void subscriptions.refetch()}
        empty={{
          icon: CreditCard,
          title: t.admin.subscriptions.empty,
          description: t.admin.subscriptions.emptyDescription,
        }}
      />
      <Pagination
        label={t.admin.nav.subscriptions}
        total={subscriptions.data?.total}
        offset={table.offset}
        limit={table.limit}
        onChange={table.setOffset}
      />
    </div>
  );
}
