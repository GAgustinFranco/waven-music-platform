import type { Metadata } from 'next';
import { Suspense } from 'react';
import { VerifyEmailView } from '@/features/auth/verify-email-view';
import { getT } from '@/lib/i18n/server';

export const generateMetadata = async (): Promise<Metadata> => ({
  title: (await getT()).titles.verifyEmail,
  // The token is in the URL: never send it to other sites.
  referrer: 'no-referrer',
  robots: { index: false },
});

export default function VerifyEmailPage() {
  return (
    <Suspense>
      <VerifyEmailView />
    </Suspense>
  );
}
