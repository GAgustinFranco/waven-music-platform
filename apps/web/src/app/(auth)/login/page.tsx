import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { GoogleG } from '@/components/icons/google-g';
import { LoginBackdrop } from '@/features/auth/backdrop/login-backdrop';
import { EqualizerMark } from '@/features/auth/equalizer-mark';
import { PasswordAuthForm } from '@/features/auth/password-auth-form';
import { getT } from '@/lib/i18n/server';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).titles.login };
}

async function LoginError({ searchParams }: { searchParams: PageProps<'/login'>['searchParams'] }) {
  const [{ error }, t] = await Promise.all([searchParams, getT()]);
  const message = error === 'oauth_failed' ? t.auth.oauthFailed : undefined;
  if (!message) {
    return null;
  }
  return (
    <p role="alert" className="text-destructive text-center text-sm">
      {message}
    </p>
  );
}

export default async function LoginPage({ searchParams }: PageProps<'/login'>) {
  const t = await getT();
  return (
    <main className="relative isolate flex min-h-dvh flex-1 items-center justify-center overflow-hidden p-6">
      {/* One of three interactive covers backdrops, picked at random. */}
      <LoginBackdrop />
      <div className="bg-surface/70 border-foreground/10 relative z-10 flex w-full max-w-100 flex-col gap-5 rounded-2xl border p-6 sm:p-8 shadow-2xl shadow-background/80 backdrop-blur-xl backdrop-saturate-150">
        <div className="flex flex-col items-center gap-2 text-center">
          <h1 className="font-heading flex items-center gap-2.5 text-3xl font-semibold tracking-tight">
            <EqualizerMark />
            Waven
          </h1>
          <p className="text-muted-foreground text-sm">{t.auth.tagline}</p>
        </div>
        <Suspense>
          <LoginError searchParams={searchParams} />
        </Suspense>
        <PasswordAuthForm />
        <div className="text-muted-foreground flex items-center gap-3 text-xs">
          <span aria-hidden="true" className="bg-border h-px flex-1" />
          {t.auth.orContinue}
          <span aria-hidden="true" className="bg-border h-px flex-1" />
        </div>
        {/* A full page navigation: the API redirects to Google and back. */}
        <a
          href="/api/auth/google"
          aria-label={t.auth.google}
          title={t.auth.google}
          className="bg-foreground ease-standard hover:ring-brand/40 flex size-13 items-center justify-center self-center rounded-full shadow-lg shadow-background/60 transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:scale-105 hover:ring-4 active:scale-95"
        >
          <GoogleG className="size-6" />
        </a>
        <Link
          href="/privacy"
          className="text-muted-foreground hover:text-foreground self-center text-xs underline-offset-4 hover:underline"
        >
          {t.privacy.link}
        </Link>
      </div>
    </main>
  );
}
