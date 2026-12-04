import { describe, expect, it } from 'vitest';
import {
  DEFAULT_LOCALE,
  isLocale,
  LANGUAGE_NAMES,
  LOCALE_COOKIE,
  LOCALES,
  languageOptions,
  localeCookie,
  resolveLocale,
} from './locale';

describe('resolveLocale', () => {
  it('keeps a supported locale', () => {
    expect(resolveLocale('es')).toBe('es');
    expect(resolveLocale('en')).toBe('en');
  });

  it('falls back to English for a missing or unknown value', () => {
    expect(DEFAULT_LOCALE).toBe('en');
    expect(resolveLocale(undefined)).toBe('en');
    expect(resolveLocale(null)).toBe('en');
    expect(resolveLocale('')).toBe('en');
    expect(resolveLocale('fr')).toBe('en');
    expect(resolveLocale('ES')).toBe('en');
  });
});

describe('isLocale', () => {
  it('accepts only the supported codes', () => {
    expect(isLocale('es')).toBe(true);
    expect(isLocale('pt')).toBe(false);
    expect(isLocale(1)).toBe(false);
  });
});

describe('localeCookie', () => {
  it('is site-wide, lasts a year and is not sent cross-site', () => {
    const cookie = localeCookie('es');
    expect(cookie.startsWith(`${LOCALE_COOKIE}=es;`)).toBe(true);
    expect(cookie).toContain('Path=/');
    expect(cookie).toContain(`Max-Age=${60 * 60 * 24 * 365}`);
    expect(cookie).toContain('SameSite=Lax');
  });
});

describe('languageOptions', () => {
  it('offers every language once, English (the default) first', () => {
    const options = languageOptions();
    expect(options.map((option) => option.locale)).toEqual([...LOCALES]);
    expect(options[0]).toEqual({ locale: DEFAULT_LOCALE, name: 'English' });
    expect(options[1]).toEqual({ locale: 'es', name: 'Español' });
  });

  it('names each language in itself, never twice the same', () => {
    const names = Object.values(LANGUAGE_NAMES);
    expect(new Set(names).size).toBe(LOCALES.length);
  });
});
