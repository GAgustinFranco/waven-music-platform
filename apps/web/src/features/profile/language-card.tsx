'use client';

import { Check, Languages } from 'lucide-react';
import { useId } from 'react';
import { useLocale, useSetLocale, useT } from '@/lib/i18n/i18n-provider';
import { LOCALES, type Locale } from '@/lib/i18n/locale';

const CARD =
  'bg-surface flex flex-col gap-4 rounded-lg p-5 sm:p-6 border border-transparent transition-[border-color,box-shadow] duration-200 ease-standard hover:border-foreground/12 hover:shadow-lg hover:shadow-black/30 focus-within:border-foreground/12';

/** Each language is named in itself, so it can be found whatever language is on. */
const NATIVE_NAMES: Record<Locale, string> = { en: 'English', es: 'Español' };

/**
 * The interface language (Free and Premium). It is kept per device in a cookie,
 * so the server renders the next visit straight in that language.
 */
export function LanguageCard() {
  const id = useId();
  const t = useT();
  const locale = useLocale();
  const setLocale = useSetLocale();

  return (
    <section aria-labelledby={`${id}-title`} className={`${CARD} @container`}>
      {/* When the card spans a whole row, the text and the options sit side by side. */}
      <div className="flex flex-col gap-4 @2xl:flex-row @2xl:items-center @2xl:justify-between">
        <div className="flex flex-col gap-4">
          <h2 id={`${id}-title`} className="flex items-center gap-2 text-xl font-semibold">
            <Languages aria-hidden="true" className="text-muted-foreground size-5" />
            {t.profile.language}
          </h2>
          <p className="text-muted-foreground text-sm">{t.profile.languageHint}</p>
        </div>
        <div
          role="radiogroup"
          aria-labelledby={`${id}-title`}
          className="flex shrink-0 flex-wrap gap-2"
        >
          {LOCALES.map((option) => {
            const selected = option === locale;
            return (
              <button
                key={option}
                type="button"
                role="radio"
                aria-checked={selected}
                lang={option}
                onClick={() => (selected ? undefined : setLocale(option))}
                className={
                  selected
                    ? 'border-brand flex items-center gap-2 rounded-full border-2 px-4 py-1.5 text-sm font-semibold'
                    : 'border-border hover:border-input flex items-center gap-2 rounded-full border-2 px-4 py-1.5 text-sm font-medium'
                }
              >
                {NATIVE_NAMES[option]}
                {selected ? <Check aria-hidden="true" className="text-brand size-4" /> : null}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
