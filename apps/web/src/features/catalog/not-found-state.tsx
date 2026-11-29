'use client';

import { SearchX } from 'lucide-react';
import Link from 'next/link';
import { EmptyState } from '@/components/catalog/states';
import { Button } from '@/components/ui/button';
import { useT } from '@/lib/i18n/i18n-provider';

export function NotFoundState({ kind }: { kind: 'album' | 'artist' | 'playlist' }) {
  const t = useT();
  return (
    <div className="px-gutter lg:px-gutter-lg pt-20">
      <EmptyState
        icon={SearchX}
        as="h1"
        title={t.catalog.notFound[kind]}
        description={t.catalog.notFoundDescription}
      >
        <Button asChild variant="secondary">
          <Link href="/">{t.catalog.goHome}</Link>
        </Button>
      </EmptyState>
    </div>
  );
}
