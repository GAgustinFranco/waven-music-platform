'use client';

import { useRouter } from 'next/navigation';
import { createContext, type ReactNode, useCallback, useContext, useEffect, useState } from 'react';
import { type Dictionary, getDictionary } from './dictionaries';
import { DEFAULT_LOCALE, type Locale, localeCookie } from './locale';

interface I18nValue {
  locale: Locale;
  t: Dictionary;
  setLocale: (locale: Locale) => void;
}

const I18nContext = createContext<I18nValue>({
  locale: DEFAULT_LOCALE,
  t: getDictionary(DEFAULT_LOCALE),
  setLocale: () => undefined,
});

/**
 * Holds the active language. The server reads the cookie and passes `initialLocale`,
 * so the first HTML is already translated (no flash). Switching rewrites the cookie,
 * swaps the dictionary at once and refreshes the server parts (page titles).
 */
export function I18nProvider({
  initialLocale,
  children,
}: {
  initialLocale: Locale;
  children: ReactNode;
}) {
  const router = useRouter();
  const [locale, setLocaleState] = useState(initialLocale);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const setLocale = useCallback(
    (next: Locale) => {
      document.cookie = localeCookie(next);
      setLocaleState(next);
      router.refresh();
    },
    [router],
  );

  return (
    <I18nContext value={{ locale, t: getDictionary(locale), setLocale }}>{children}</I18nContext>
  );
}

/** The dictionary of the active language: `const t = useT(); t.nav.home`. */
export const useT = (): Dictionary => useContext(I18nContext).t;

export const useLocale = (): Locale => useContext(I18nContext).locale;

export const useSetLocale = () => useContext(I18nContext).setLocale;
