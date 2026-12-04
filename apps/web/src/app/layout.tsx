import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import { type ReactNode, Suspense } from 'react';
import { getLocale } from '@/lib/i18n/server';
import { Providers } from './providers';
import './globals.css';

const geistSans = Geist({ variable: '--font-geist-sans', subsets: ['latin'] });
const geistMono = Geist_Mono({ variable: '--font-geist-mono', subsets: ['latin'] });

export const metadata: Metadata = {
  title: { default: 'Waven', template: '%s · Waven' },
  description: 'Stream music, build playlists and discover new artists.',
  // Chrome's own opt-out from Google Translate, next to `translate="no"` on <html>.
  other: { google: 'notranslate' },
};

/** Reads the language cookie, so the streamed HTML is already in the visitor's language. */
async function LocalizedProviders({ children }: { children: ReactNode }) {
  const locale = await getLocale();
  return <Providers locale={locale}>{children}</Providers>;
}

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    // The UI is dark theme only (see docs/SPEC.md). `lang` follows the chosen language
    // once the I18nProvider mounts; the static shell says English, the default.
    // `translate="no"`: Waven ships its own Spanish, so browser machine translation is
    // turned off (it rewrote the "English" option as "Español" and hid the real default).
    <html
      lang="en"
      translate="no"
      className={`dark ${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        {/* The cookie is request-time data; the whole app streams in right after the shell. */}
        <Suspense>
          <LocalizedProviders>{children}</LocalizedProviders>
        </Suspense>
      </body>
    </html>
  );
}
