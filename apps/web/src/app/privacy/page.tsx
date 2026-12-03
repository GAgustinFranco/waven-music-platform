import Link from 'next/link';
import { EqualizerMark } from '@/features/auth/equalizer-mark';
import { getT, pageTitle } from '@/lib/i18n/server';

/** Where people ask for their data to be deleted (docs/SPEC.md, Assumptions). */
const CONTACT_URL = 'https://github.com/GAgustinFranco';

export const generateMetadata = pageTitle('privacy');

/**
 * Public privacy policy, open with or without a session. Google needs its URL to
 * publish the OAuth consent screen.
 */
export default async function PrivacyPage() {
  const t = await getT();
  const copy = t.privacy;

  return (
    <main className="flex min-h-dvh flex-1 justify-center p-6 sm:py-12">
      <article className="bg-surface flex w-full max-w-2xl flex-col gap-6 rounded-lg p-6 sm:p-10">
        <header className="flex flex-col gap-3">
          <p className="font-heading flex items-center gap-2 text-lg font-semibold">
            <EqualizerMark />
            Waven
          </p>
          <h1 className="text-3xl font-bold tracking-tight">{t.titles.privacy}</h1>
          <p className="text-muted-foreground text-sm">{copy.updated}</p>
          <p>{copy.intro}</p>
        </header>

        {copy.sections.map((section) => (
          <section key={section.heading} className="flex flex-col gap-2">
            <h2 className="text-xl font-semibold">{section.heading}</h2>
            <ul className="text-muted-foreground flex list-disc flex-col gap-2 pl-5">
              {section.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>
        ))}

        <section className="flex flex-col gap-2">
          <h2 className="text-xl font-semibold">{copy.contactHeading}</h2>
          <p className="text-muted-foreground">
            {copy.contactBody}{' '}
            <a
              href={CONTACT_URL}
              target="_blank"
              rel="noreferrer"
              className="text-foreground underline underline-offset-4 hover:text-brand"
            >
              github.com/GAgustinFranco
              <span className="sr-only"> {t.common.newTab}</span>
            </a>
          </p>
        </section>

        <Link
          href="/"
          className="text-brand hover:text-brand-hover self-start text-sm font-medium underline-offset-4 hover:underline"
        >
          {copy.backToWaven}
        </Link>
      </article>
    </main>
  );
}
