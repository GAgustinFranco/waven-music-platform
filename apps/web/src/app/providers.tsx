'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { LazyMotion, MotionConfig } from 'motion/react';
import { type ReactNode, Suspense, useState } from 'react';
import { Toaster } from '@/components/ui/sonner';
import { AuthBootstrap } from '@/features/auth/auth-bootstrap';
import { WakingNotice } from '@/features/auth/waking-notice';
import { ApiError } from '@/lib/api/queries';
import { I18nProvider } from '@/lib/i18n/i18n-provider';
import type { Locale } from '@/lib/i18n/locale';
import { EASE_STANDARD } from '@/lib/motion';

const loadMotionFeatures = () => import('@/lib/motion-features').then((module) => module.default);

function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60_000,
        // Client errors (401, 403, 404…) will not fix themselves on retry.
        // Server and network errors get about 15 s (2 + 4 + 8), enough for the proxy to
        // reach an API that went back to sleep while the tab sat idle.
        retry: (failureCount, error) =>
          !(error instanceof ApiError && error.statusCode < 500) && failureCount < 3,
        retryDelay: (attempt) => Math.min(2_000 * 2 ** attempt, 8_000),
      },
    },
  });
}

export function Providers({ locale, children }: { locale: Locale; children: ReactNode }) {
  const [queryClient] = useState(createQueryClient);

  return (
    <QueryClientProvider client={queryClient}>
      <I18nProvider initialLocale={locale}>
        {/* Components use the slim `m`, and the animation features load in their own chunk;
            `strict` throws on a full `motion` component, which would pull them back in. */}
        <LazyMotion features={loadMotionFeatures} strict>
          {/* `reducedMotion="user"` drops transform/layout animations under prefers-reduced-motion. */}
          <MotionConfig reducedMotion="user" transition={{ duration: 0.25, ease: EASE_STANDARD }}>
            {/* Reads the pathname (request-time data); it renders nothing, so no fallback. */}
            <Suspense>
              <AuthBootstrap />
            </Suspense>
            {children}
            <WakingNotice />
            <Toaster />
          </MotionConfig>
        </LazyMotion>
      </I18nProvider>
    </QueryClientProvider>
  );
}
