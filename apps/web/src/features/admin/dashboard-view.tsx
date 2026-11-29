'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import {
  CircleAlert,
  CircleCheck,
  Clock,
  Gem,
  LoaderCircle,
  type LucideIcon,
  ShieldCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { useId, useState } from 'react';
import { cn } from 'cn';
import { AnimatedNumber } from '@/components/ui/animated-number';
import { ErrorState, LoadingStatus } from '@/components/catalog/states';
import { Skeleton } from '@/components/ui/skeleton';
import { useAdminReady } from './admin-gate';
import {
  type AdminStats,
  adminStatsQuery,
  adminTrendsQuery,
  type MonthlyTrend,
} from '@/lib/api/admin';
import { PageHeader, SelectField } from './table';
import { BarChart, CHART_COLORS, ChartLegend, type ChartSeries } from './charts/bar-chart';
import { ChartCard, ChartCardSkeleton } from './charts/chart-card';
import { axisMonth, isEmptySeries, longMonth, shortDay, summarize } from './charts/chart-data';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { useLocale, useT } from '@/lib/i18n/i18n-provider';

const RANGES = ['7', '14', '30'] as const;
type Range = (typeof RANGES)[number];

const CARD = 'bg-surface flex flex-col gap-4 rounded-lg p-5';

/** Basic metrics (US-19): users, Premium users, plays per day and most played tracks. */
export function DashboardView() {
  const t = useT();
  const ready = useAdminReady();
  const [range, setRange] = useState<Range>('14');
  const stats = useQuery({
    ...adminStatsQuery(Number(range)),
    enabled: ready,
    placeholderData: keepPreviousData,
  });

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={t.admin.nav.dashboard}
        description={t.admin.dashboard.description}
        actions={
          <SelectField
            label={t.admin.dashboard.playsRange}
            value={range}
            onChange={setRange}
            options={RANGES.map((value) => ({ value, label: t.admin.lastDays(Number(value)) }))}
            className="w-40"
          />
        }
      />
      {stats.isError && !stats.data ? (
        <ErrorState
          title={t.admin.dashboard.metricsError}
          onRetry={() => void stats.refetch()}
          retrying={stats.isFetching}
        />
      ) : stats.data ? (
        <Metrics stats={stats.data} stale={stats.isPlaceholderData} />
      ) : (
        <DashboardSkeleton />
      )}
      <TrendsSection />
    </div>
  );
}

function Metrics({ stats, stale }: { stats: AdminStats; stale: boolean }) {
  const t = useT();
  return (
    <div className="flex flex-col gap-6">
      <dl className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile icon={Users} label={t.admin.dashboard.users} value={stats.users.total} />
        <StatTile icon={Gem} label={t.admin.dashboard.premiumUsers} value={stats.users.premium} />
        <StatTile
          icon={UserPlus}
          label={t.admin.dashboard.newUsers}
          value={stats.users.newLast7Days}
        />
        <StatTile icon={ShieldCheck} label={t.admin.dashboard.admins} value={stats.users.admins} />
      </dl>
      <div className={cn('grid gap-6 transition-opacity lg:grid-cols-5', stale && 'opacity-75')}>
        <PlaysChart days={stats.playsPerDay} className="lg:col-span-3" />
        <TopTracks tracks={stats.topTracks} className="lg:col-span-2" />
      </div>
      <TrackStatusCard tracks={stats.tracks} />
    </div>
  );
}

function StatTile({
  icon: Icon,
  label,
  value,
}: {
  icon: LucideIcon;
  label: string;
  value: number;
}) {
  return (
    <div className="bg-surface flex flex-col gap-2 rounded-lg p-5">
      <dt className="text-muted-foreground flex items-center gap-2 text-sm font-medium">
        <Icon aria-hidden="true" className="size-4" />
        {label}
      </dt>
      <dd className="text-3xl font-bold tabular-nums">
        <AnimatedNumber value={value} />
      </dd>
    </div>
  );
}

const playSeries = (t: Dictionary) =>
  [
    {
      key: 'plays',
      label: t.admin.dashboard.playsLabel,
      color: CHART_COLORS.brand,
      hoverColor: CHART_COLORS.brandHover,
    },
  ] as const satisfies readonly ChartSeries<'plays'>[];

const growthSeries = (t: Dictionary) =>
  [
    {
      key: 'signUps',
      label: t.admin.dashboard.signUps,
      color: CHART_COLORS.neutral,
      hoverColor: CHART_COLORS.neutralHover,
    },
    {
      key: 'subscriptions',
      label: t.admin.dashboard.newSubscriptions,
      color: CHART_COLORS.brand,
      hoverColor: CHART_COLORS.brandHover,
    },
  ] as const satisfies readonly ChartSeries<'signUps' | 'subscriptions'>[];

/** Plays per UTC day for the selected range. */
function PlaysChart({ days, className }: { days: AdminStats['playsPerDay']; className?: string }) {
  const t = useT();
  const locale = useLocale();
  const day = (date: string) => shortDay(date, locale);
  const playsText = t.admin.dashboard.plays;
  const { total, peakIndex } = summarize(days.map((day) => day.plays));
  const peak = peakIndex === null ? undefined : days[peakIndex];
  return (
    <ChartCard
      title={t.admin.dashboard.playsPerDay}
      summary={t.admin.dashboard.playsPerDaySummary(
        playsText(total),
        days.length,
        peak ? { day: day(peak.date), plays: playsText(peak.plays) } : null,
      )}
      empty={total === 0}
      emptyText={t.admin.dashboard.noPlays}
      table={{
        columns: [
          { label: t.admin.dashboard.day },
          { label: t.admin.dashboard.playsLabel, numeric: true },
        ],
        rows: days.map((entry) => ({ key: entry.date, cells: [day(entry.date), entry.plays] })),
      }}
      className={className}
    >
      <BarChart
        data={days}
        xKey="date"
        series={playSeries(t)}
        title={t.admin.dashboard.playsPerDay}
        formatTick={day}
        formatLabel={day}
        formatValue={playsText}
      />
    </ChartCard>
  );
}

const MONTH_RANGES = ['6', '12', '24'] as const;
type MonthRange = (typeof MONTH_RANGES)[number];

/** Monthly growth: sign-ups and subscriptions share a scale; plays get their own chart. */
function TrendsSection() {
  const t = useT();
  const ready = useAdminReady();
  const [range, setRange] = useState<MonthRange>('12');
  const trends = useQuery({
    ...adminTrendsQuery(Number(range)),
    enabled: ready,
    placeholderData: keepPreviousData,
  });

  return (
    <section aria-label={t.admin.dashboard.monthlyTrends} className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold">{t.admin.dashboard.trends}</h2>
          <p className="text-muted-foreground text-sm">{t.admin.dashboard.perMonth}</p>
        </div>
        <SelectField
          label={t.admin.dashboard.trendsRange}
          value={range}
          onChange={setRange}
          options={MONTH_RANGES.map((value) => ({
            value,
            label: t.admin.lastMonths(Number(value)),
          }))}
          className="w-44"
        />
      </div>
      {trends.isError && !trends.data ? (
        <ErrorState
          title={t.admin.dashboard.trendsError}
          onRetry={() => void trends.refetch()}
          retrying={trends.isFetching}
        />
      ) : trends.data ? (
        <div className="grid gap-6 lg:grid-cols-2">
          <GrowthChart months={trends.data.months} stale={trends.isPlaceholderData} />
          <MonthlyPlaysChart months={trends.data.months} stale={trends.isPlaceholderData} />
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <LoadingStatus label={t.admin.dashboard.loadingTrends} />
          <ChartCardSkeleton legend />
          <ChartCardSkeleton />
        </div>
      )}
    </section>
  );
}

function GrowthChart({ months, stale }: { months: MonthlyTrend[]; stale: boolean }) {
  const t = useT();
  const locale = useLocale();
  const series = growthSeries(t);
  const label = (month: string) => longMonth(month, locale);
  const tick = (month: string) => axisMonth(month, locale);
  const signUps = summarize(months.map((month) => month.signUps)).total;
  const subscriptions = summarize(months.map((month) => month.subscriptions)).total;
  return (
    <ChartCard
      title={t.admin.dashboard.growthTitle}
      summary={t.admin.dashboard.growthSummary(signUps, subscriptions, months.length)}
      legend={<ChartLegend series={series} />}
      empty={isEmptySeries(
        months.map((month) => month.signUps),
        months.map((month) => month.subscriptions),
      )}
      emptyText={t.admin.dashboard.noGrowth}
      table={{
        columns: [
          { label: t.admin.dashboard.month },
          { label: t.admin.dashboard.signUps, numeric: true },
          { label: t.admin.nav.subscriptions, numeric: true },
        ],
        rows: months.map((month) => ({
          key: month.month,
          cells: [label(month.month), month.signUps, month.subscriptions],
        })),
      }}
      stale={stale}
    >
      <BarChart
        data={months}
        xKey="month"
        series={series}
        title={t.admin.dashboard.growthChartTitle}
        formatTick={tick}
        formatLabel={label}
        formatValue={(value, item) =>
          item.key === 'signUps'
            ? t.admin.dashboard.signUpCount(value)
            : t.admin.dashboard.subscriptionCount(value)
        }
      />
    </ChartCard>
  );
}

function MonthlyPlaysChart({ months, stale }: { months: MonthlyTrend[]; stale: boolean }) {
  const t = useT();
  const locale = useLocale();
  const playsText = t.admin.dashboard.plays;
  const label = (month: string) => longMonth(month, locale);
  const tick = (month: string) => axisMonth(month, locale);
  const { total, peakIndex } = summarize(months.map((month) => month.plays));
  const peak = peakIndex === null ? undefined : months[peakIndex];
  return (
    <ChartCard
      title={t.admin.dashboard.playsPerMonth}
      summary={t.admin.dashboard.playsPerMonthSummary(
        playsText(total),
        months.length,
        peak ? label(peak.month) : null,
      )}
      empty={total === 0}
      emptyText={t.admin.dashboard.noPlays}
      table={{
        columns: [
          { label: t.admin.dashboard.month },
          { label: t.admin.dashboard.playsLabel, numeric: true },
        ],
        rows: months.map((month) => ({
          key: month.month,
          cells: [label(month.month), month.plays],
        })),
      }}
      stale={stale}
    >
      <BarChart
        data={months}
        xKey="month"
        series={playSeries(t)}
        title={t.admin.dashboard.playsPerMonth}
        formatTick={tick}
        formatLabel={label}
        formatValue={playsText}
      />
    </ChartCard>
  );
}

function TopTracks({ tracks, className }: { tracks: AdminStats['topTracks']; className?: string }) {
  const t = useT();
  const id = useId();
  const max = Math.max(1, ...tracks.map((track) => track.playCount));
  return (
    <section aria-labelledby={`${id}-title`} className={cn(CARD, className)}>
      <div>
        <h2 id={`${id}-title`} className="text-lg font-semibold">
          {t.admin.dashboard.topTracks}
        </h2>
        <p className="text-muted-foreground text-sm">{t.admin.dashboard.allTime}</p>
      </div>
      {tracks.length === 0 ? (
        <p className="text-muted-foreground text-sm">{t.admin.dashboard.nothingPlayed}</p>
      ) : (
        <ol className="flex flex-col gap-3">
          {tracks.map((track) => (
            <li key={track.id} className="flex flex-col gap-1">
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="min-w-0 truncate">
                  <span className="font-medium">{track.title}</span>
                  <span className="text-muted-foreground"> · {track.artist.name}</span>
                </span>
                <span className="text-muted-foreground shrink-0 tabular-nums">
                  {t.admin.dashboard.plays(track.playCount)}
                </span>
              </div>
              <div aria-hidden="true" className="bg-surface-2 h-2 overflow-hidden rounded-full">
                <div
                  className="bg-brand h-full rounded-full"
                  style={{ width: `${(track.playCount / max) * 100}%` }}
                />
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

const STATUS_ROWS = [
  { key: 'ready', icon: CircleCheck, className: 'text-success' },
  { key: 'processing', icon: LoaderCircle, className: 'text-brand' },
  { key: 'pending', icon: Clock, className: 'text-warning' },
  { key: 'failed', icon: CircleAlert, className: 'text-danger' },
] as const;

function TrackStatusCard({ tracks }: { tracks: AdminStats['tracks'] }) {
  const t = useT();
  const id = useId();
  return (
    <section aria-labelledby={`${id}-title`} className={CARD}>
      <div>
        <h2 id={`${id}-title`} className="text-lg font-semibold">
          {t.admin.dashboard.catalog}
        </h2>
        <p className="text-muted-foreground text-sm">
          {t.admin.dashboard.catalogSummary(t.count.tracks(tracks.total))}
        </p>
      </div>
      <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {STATUS_ROWS.map(({ key, icon: Icon, className }) => (
          <div
            key={key}
            className="bg-surface-2 flex items-center justify-between rounded-md px-4 py-3"
          >
            <dt className="flex items-center gap-2 text-sm">
              <Icon aria-hidden="true" className={cn('size-4', className)} />
              {t.admin.trackStatus[key]}
            </dt>
            <dd className="font-semibold tabular-nums">{tracks[key]}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function DashboardSkeleton() {
  const t = useT();
  return (
    <div className="flex flex-col gap-6">
      <LoadingStatus label={t.admin.dashboard.loadingMetrics} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <Skeleton key={index} className="h-24 rounded-lg" />
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-5">
        <ChartCardSkeleton className="lg:col-span-3" />
        <Skeleton className="h-72 rounded-lg lg:col-span-2" />
      </div>
      <Skeleton className="h-36 rounded-lg" />
    </div>
  );
}
