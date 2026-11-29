'use client';

import type { ReactNode } from 'react';
import { ErrorState } from '@/components/catalog/states';
import { useAuthStore } from '@/stores/auth.store';
import { useT } from '@/lib/i18n/i18n-provider';

/** Shows a retryable error instead of endless skeletons when the API cannot be reached. */
export function SessionGate({ children }: { children: ReactNode }) {
  const t = useT();
  const status = useAuthStore((state) => state.status);
  const retry = useAuthStore((state) => state.retry);

  if (status === 'unreachable') {
    return (
      <div className="px-gutter lg:px-gutter-lg pt-20">
        <ErrorState as="h1" title={t.auth.unreachableTitle} onRetry={retry} />
      </div>
    );
  }

  return children;
}
