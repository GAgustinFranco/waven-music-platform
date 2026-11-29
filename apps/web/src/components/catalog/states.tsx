'use client';

import { CircleAlert, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { EmptyIllustration } from './empty-illustration';
import { useT } from '@/lib/i18n/i18n-provider';

type HeadingLevel = 'h1' | 'h2' | 'h3';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description?: string;
  children?: ReactNode;
  /** Heading level that fits the surrounding outline. */
  as?: HeadingLevel;
  /** Decorative layer painted behind the content (absolutely positioned, `-z-10`). */
  backdrop?: ReactNode;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  children,
  as: Heading = 'h2',
  backdrop,
}: EmptyStateProps) {
  return (
    <div className="bg-surface relative isolate flex flex-col items-center gap-3 rounded-md px-6 py-10 text-center">
      {backdrop}
      <EmptyIllustration icon={Icon} />
      <Heading className="text-base font-semibold">{title}</Heading>
      {description ? <p className="text-muted-foreground max-w-sm text-sm">{description}</p> : null}
      {children}
    </div>
  );
}

interface ErrorStateProps {
  title?: string;
  onRetry: () => void;
  retrying?: boolean;
  as?: HeadingLevel;
}

export function ErrorState({ title, onRetry, retrying = false, as = 'h2' }: ErrorStateProps) {
  const t = useT();
  return (
    <div role="alert">
      <EmptyState
        icon={CircleAlert}
        title={title ?? t.common.errorTitle}
        description={t.common.errorDescription}
        as={as}
      >
        <Button variant="secondary" onClick={onRetry} disabled={retrying}>
          {retrying ? t.common.retrying : t.common.tryAgain}
        </Button>
      </EmptyState>
    </div>
  );
}

/** Announces a loading region to assistive tech while skeletons are on screen. */
export function LoadingStatus({ label }: { label: string }) {
  return (
    <p role="status" className="sr-only">
      {label}
    </p>
  );
}
