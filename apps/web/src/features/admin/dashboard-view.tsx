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
import { pluralize } from '@/lib/format';
import { PageHeader, SelectField } from './table';
import { BarChart, CHART_COLORS, ChartLegend, type ChartSeries } from './charts/bar-chart';
import { ChartCard, ChartCardSkeleton } from './charts/chart-card';
import { axisMonth, isEmptySeries, longMonth, shortDay, summarize } from './charts/chart-data';

const RANGES = [
  { value: '7', label: 'Last 7 days' },
  { value: '14', label: 'Last 14 days' },
  { value: '30', label: 'Last 30 days' },
] as const;
type Range = (typeof RANGES)[number]['value'];

const CARD = 'bg-surface flex flex-col gap-4 rounded-lg p-5';

/** Basic metrics (US-19): users, Premium users, plays per day and most played tracks. */
export function DashboardView() {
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
        title="Dashboard"
        description="How Waven is doing."
        actions={
          <SelectField
            label="Time range for plays"
            value={range}
            onChange={setRange}
            options={RANGES}
            className="w-40"
          />
        }
      />
      {stats.isError && !stats.data ? (
        <ErrorState
          title="We couldn't load the metrics"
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
  return (
    <div className="flex flex-col gap-6">
      <dl className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile icon={Users} label="Users" value={stats.users.total} />
        <StatTile icon={Gem} label="Premium users" value={stats.users.premium} />
        <StatTile icon={UserPlus} label="New in the last 7 days" value={stats.users.newLast7Days} />
        <StatTile icon={ShieldCheck} label="Admins" value={stats.users.admins} />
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

const PLAY_SERIES = [
  { key: 'plays', label: 'Plays', color: CHART_COLORS.brand, hoverColor: CHART_COLORS.brandHover },
] as const satisfies readonly ChartSeries<'plays'>[];

const GROWTH_SERIES = [
  {
    key: 'signUps',
    label: 'Sign-ups',
    color: CHART_COLORS.neutral,
    hoverColor: CHART_COLORS.neutralHover,
  },
  {
    key: 'subscriptions',
    label: 'New subscriptions',
    color: CHART_COLORS.brand,
    hoverColor: CHART_COLORS.brandHover,
  },
] as const satisfies readonly ChartSeries<'signUps' | 'subscriptions'>[];

const playsText = (value: number) => pluralize(value, 'play');

/** Plays per UTC day for the selected range. */
function PlaysChart({ days, className }: { days: AdminStats['playsPerDay']; className?: string }) {
  const { total, peakIndex } = summarize(days.map((day) => day.plays));
  const peak = peakIndex === null ? undefined : days[peakIndex];
  return (
    <ChartCard
      title="Plays per day"
      summary={
        <>
          {playsText(total)} in {days.length} days (UTC)
          {peak && `, peaking on ${shortDay(peak.date)} with ${playsText(peak.plays)}`}
        </>
      }
      empty={total === 0}
      emptyText="No plays in this period."
      table={{
        columns: [{ label: 'Day' }, { label: 'Plays', numeric: true }],
        rows: days.map((day) => ({ key: day.date, cells: [shortDay(day.date), day.plays] })),
      }}
      className={className}
    >
      <BarChart
        data={days}
        xKey="date"
        series={PLAY_SERIES}
        title="Plays per day"
        formatTick={shortDay}
        formatLabel={shortDay}
        formatValue={playsText}
      />
    </ChartCard>
  );
}

const MONTH_RANGES = [
  { value: '6', label: 'Last 6 months' },
  { value: '12', label: 'Last 12 months' },
  { value: '24', label: 'Last 24 months' },
] as const;
type MonthRange = (typeof MONTH_RANGES)[number]['value'];

/** Monthly growth: sign-ups and subscriptions share a scale; plays get their own chart. */
function TrendsSection() {
  const ready = useAdminReady();
  const [range, setRange] = useState<MonthRange>('12');
  const trends = useQuery({
    ...adminTrendsQuery(Number(range)),
    enabled: ready,
    placeholderData: keepPreviousData,
  });

  return (
    <section aria-label="Monthly trends" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold">Trends</h2>
          <p className="text-muted-foreground text-sm">Per calendar month (UTC)</p>
        </div>
        <SelectField
          label="Time range for trends"
          value={range}
          onChange={setRange}
          options={MONTH_RANGES}
          className="w-44"
        />
      </div>
      {trends.isError && !trends.data ? (
        <ErrorState
          title="We couldn't load the trends"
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
          <LoadingStatus label="Loading trends" />
          <ChartCardSkeleton legend />
          <ChartCardSkeleton />
        </div>
      )}
    </section>
  );
}

function GrowthChart({ months, stale }: { months: MonthlyTrend[]; stale: boolean }) {
  const signUps = summarize(months.map((month) => month.signUps)).total;
  const subscriptions = summarize(months.map((month) => month.subscriptions)).total;
  return (
    <ChartCard
      title="Sign-ups and subscriptions"
      summary={`${pluralize(signUps, 'sign-up')} and ${pluralize(subscriptions, 'new subscription')} in ${months.length} months`}
      legend={<ChartLegend series={GROWTH_SERIES} />}
      empty={isEmptySeries(
        months.map((month) => month.signUps),
        months.map((month) => month.subscriptions),
      )}
      emptyText="No sign-ups or subscriptions in this period."
      table={{
        columns: [
          { label: 'Month' },
          { label: 'Sign-ups', numeric: true },
          { label: 'Subscriptions', numeric: true },
        ],
        rows: months.map((month) => ({
          key: month.month,
          cells: [longMonth(month.month), month.signUps, month.subscriptions],
        })),
      }}
      stale={stale}
    >
      <BarChart
        data={months}
        xKey="month"
        series={GROWTH_SERIES}
        title="Sign-ups and new subscriptions per month"
        formatTick={axisMonth}
        formatLabel={longMonth}
        formatValue={(value, series) =>
          series.key === 'signUps'
            ? pluralize(value, 'sign-up')
            : pluralize(value, 'new subscription')
        }
      />
    </ChartCard>
  );
}

function MonthlyPlaysChart({ months, stale }: { months: MonthlyTrend[]; stale: boolean }) {
  const { total, peakIndex } = summarize(months.map((month) => month.plays));
  const peak = peakIndex === null ? undefined : months[peakIndex];
  return (
    <ChartCard
      title="Plays per month"
      summary={
        <>
          {playsText(total)} in {months.length} months
          {peak && `, the most in ${longMonth(peak.month)}`}
        </>
      }
      empty={total === 0}
      emptyText="No plays in this period."
      table={{
        columns: [{ label: 'Month' }, { label: 'Plays', numeric: true }],
        rows: months.map((month) => ({
          key: month.month,
          cells: [longMonth(month.month), month.plays],
        })),
      }}
      stale={stale}
    >
      <BarChart
        data={months}
        xKey="month"
        series={PLAY_SERIES}
        title="Plays per month"
        formatTick={axisMonth}
        formatLabel={longMonth}
        formatValue={playsText}
      />
    </ChartCard>
  );
}

function TopTracks({ tracks, className }: { tracks: AdminStats['topTracks']; className?: string }) {
  const id = useId();
  const max = Math.max(1, ...tracks.map((track) => track.playCount));
  return (
    <section aria-labelledby={`${id}-title`} className={cn(CARD, className)}>
      <div>
        <h2 id={`${id}-title`} className="text-lg font-semibold">
          Most played tracks
        </h2>
        <p className="text-muted-foreground text-sm">All-time plays</p>
      </div>
      {tracks.length === 0 ? (
        <p className="text-muted-foreground text-sm">Nothing has been played yet.</p>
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
                  {pluralize(track.playCount, 'play')}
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
  { key: 'ready', label: 'Ready', icon: CircleCheck, className: 'text-success' },
  { key: 'processing', label: 'Processing', icon: LoaderCircle, className: 'text-brand' },
  { key: 'pending', label: 'Waiting for audio', icon: Clock, className: 'text-warning' },
  { key: 'failed', label: 'Failed', icon: CircleAlert, className: 'text-danger' },
] as const;

function TrackStatusCard({ tracks }: { tracks: AdminStats['tracks'] }) {
  const id = useId();
  return (
    <section aria-labelledby={`${id}-title`} className={CARD}>
      <div>
        <h2 id={`${id}-title`} className="text-lg font-semibold">
          Catalog
        </h2>
        <p className="text-muted-foreground text-sm">
          {pluralize(tracks.total, 'track')}, by transcoding status
        </p>
      </div>
      <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {STATUS_ROWS.map(({ key, label, icon: Icon, className }) => (
          <div
            key={key}
            className="bg-surface-2 flex items-center justify-between rounded-md px-4 py-3"
          >
            <dt className="flex items-center gap-2 text-sm">
              <Icon aria-hidden="true" className={cn('size-4', className)} />
              {label}
            </dt>
            <dd className="font-semibold tabular-nums">{tracks[key]}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function DashboardSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <LoadingStatus label="Loading metrics" />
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
