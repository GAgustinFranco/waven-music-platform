import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { type Dictionary, getDictionary } from './dictionaries';
import { type Locale, LOCALE_COOKIE, resolveLocale } from './locale';

/** The visitor's language from the cookie (request-time data: render it inside Suspense). */
export async function getLocale(): Promise<Locale> {
  const store = await cookies();
  return resolveLocale(store.get(LOCALE_COOKIE)?.value);
}

export async function getT(): Promise<Dictionary> {
  return getDictionary(await getLocale());
}

/** `export const generateMetadata = pageTitle('home');` for a translated tab title. */
export const pageTitle = (key: keyof Dictionary['titles']) => async (): Promise<Metadata> => ({
  title: (await getT()).titles[key],
});
