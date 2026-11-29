'use client';

import { type ReactNode, useId, useState } from 'react';
import { cn } from 'cn';
import { Skeleton } from '@/components/ui/skeleton';
import { useT } from '@/lib/i18n/i18n-provider';

export const CHART_CARD = 'bg-surface flex flex-col gap-4 rounded-lg p-5';
/** Chart and table share this height, so toggling between them never shifts the page. */
const BODY = 'h-56';

export interface ChartTable {
  columns: readonly { label: string; numeric?: boolean }[];
  rows: readonly { key: string; cells: readonly ReactNode[] }[];
}

interface ChartCardProps {
  title: string;
  /** One-line text summary, read with the title (the chart's text alternative). */
  summary: ReactNode;
  legend?: ReactNode;
  empty: boolean;
  emptyText: string;
  table: ChartTable;
  /** Faded while a new range loads over the previous data. */
  stale?: boolean;
  className?: string;
  children: ReactNode;
}

/** Card around a chart: title, summary, legend, empty state and a data-table view. */
export function ChartCard({
  title,
  summary,
  legend,
  empty,
  emptyText,
  table,
  stale = false,
  className,
  children,
}: ChartCardProps) {
  const t = useT();
  const id = useId();
  const [showTable, setShowTable] = useState(false);

  return (
    <section
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-summary`}
      className={cn(CHART_CARD, 'transition-opacity', stale && 'opacity-75', className)}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id={`${id}-title`} className="text-lg font-semibold">
            {title}
          </h2>
          <p id={`${id}-summary`} className="text-muted-foreground text-sm">
            {summary}
          </p>
        </div>
        {!empty && (
          <button
            type="button"
            onClick={() => setShowTable((value) => !value)}
            aria-expanded={showTable}
            aria-controls={`${id}-body`}
            className="text-muted-foreground hover:text-foreground shrink-0 rounded-md text-sm font-medium underline-offset-4 hover:underline"
          >
            {showTable ? t.admin.charts.showChart : t.admin.charts.showTable}
          </button>
        )}
      </div>
      {/* Hidden but kept in the table view, so the card keeps its height. */}
      {legend && !empty && (
        <div className={cn(showTable && 'invisible')} aria-hidden={showTable || undefined}>
          {legend}
        </div>
      )}

      <div id={`${id}-body`} className={BODY}>
        {empty ? (
          <div className="border-border text-muted-foreground flex h-full items-center justify-center rounded-md border border-dashed text-sm">
            {emptyText}
          </div>
        ) : showTable ? (
          <div
            className="h-full overflow-y-auto rounded-md"
            tabIndex={0}
            role="region"
            aria-label={t.admin.charts.tableOf(title)}
          >
            <table className="w-full text-left text-sm">
              <caption className="sr-only">{title}</caption>
              <thead className="bg-surface text-muted-foreground sticky top-0 text-xs uppercase">
                <tr>
                  {table.columns.map((column) => (
                    <th
                      key={column.label}
                      scope="col"
                      className={cn('py-1 font-medium', column.numeric && 'text-right')}
                    >
                      {column.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {table.rows.map((row) => (
                  <tr key={row.key} className="border-border border-t">
                    {row.cells.map((cell, index) => (
                      <td
                        key={table.columns[index]?.label ?? index}
                        className={cn(
                          'py-1.5',
                          table.columns[index]?.numeric && 'text-right tabular-nums',
                        )}
                      >
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          children
        )}
      </div>
    </section>
  );
}

/** Placeholder with the same box as a loaded chart card. */
export function ChartCardSkeleton({
  legend = false,
  className,
}: {
  legend?: boolean;
  className?: string;
}) {
  return (
    <div aria-hidden="true" className={cn(CHART_CARD, className)}>
      {/* Line boxes match the title (text-lg), summary and legend (text-sm). */}
      <div>
        <div className="flex h-7 items-center">
          <Skeleton className="h-5 w-40" />
        </div>
        <div className="flex h-5 items-center">
          <Skeleton className="h-3.5 w-56" />
        </div>
      </div>
      {legend && (
        <div className="flex h-5 items-center">
          <Skeleton className="h-3.5 w-48" />
        </div>
      )}
      <Skeleton className={cn(BODY, 'rounded-md')} />
    </div>
  );
}
