import { describe, expect, it } from 'vitest';
import { DEFAULT_LOCALE, isLocale, LOCALE_COOKIE, localeCookie, resolveLocale } from './locale';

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
