/** The languages the web app speaks; English is the default and the source of truth. */
export const LOCALES = ['en', 'es'] as const;

export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = 'en';

/** Each language is named in itself, so it can be found whatever language is on. */
export const LANGUAGE_NAMES: Record<Locale, string> = { en: 'English', es: 'Español' };

/** The options of the language picker, in order: English (the default) first. */
export const languageOptions = (): { locale: Locale; name: string }[] =>
  LOCALES.map((locale) => ({ locale, name: LANGUAGE_NAMES[locale] }));

/** Read on the server so the first render is already in the right language. */
export const LOCALE_COOKIE = 'waven-locale';

const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

export const isLocale = (value: unknown): value is Locale =>
  typeof value === 'string' && (LOCALES as readonly string[]).includes(value);

/** The locale stored in the cookie, or English for a missing or unknown value. */
export const resolveLocale = (value: string | undefined | null): Locale =>
  isLocale(value) ? value : DEFAULT_LOCALE;

/** A `document.cookie` assignment that keeps the choice for a year on this device. */
export const localeCookie = (locale: Locale): string =>
  `${LOCALE_COOKIE}=${locale}; Path=/; Max-Age=${ONE_YEAR_SECONDS}; SameSite=Lax`;
