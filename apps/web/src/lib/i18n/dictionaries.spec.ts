import { describe, expect, it } from 'vitest';
import { getDictionary } from './dictionaries';
import { LOCALES } from './locale';
import { en } from './messages/en';
import { es } from './messages/es';

/**
 * One sample argument for every parameter: a String object works both as text
 * (`toLowerCase`, interpolation) and as a count (`n > 0`, `n === 1`).
 */
const SAMPLE_ARG = new String('2');

type Leaf = { path: string; value: unknown };

function leaves(node: unknown, path = ''): Leaf[] {
  if (typeof node === 'object' && node !== null) {
    return Object.entries(node).flatMap(([key, value]) =>
      leaves(value, path ? `${path}.${key}` : key),
    );
  }
  return [{ path, value: node }];
}

/** Calls a message function with sample arguments of the types it most likely takes. */
function render(value: unknown): unknown {
  if (typeof value !== 'function') {
    return value;
  }
  const fn = value as (...args: unknown[]) => unknown;
  return fn(...Array.from({ length: fn.length }, () => SAMPLE_ARG));
}

describe('dictionaries', () => {
  const english = leaves(en);
  const spanish = new Map(leaves(es).map((leaf) => [leaf.path, leaf.value]));

  it('has the same keys in Spanish as in English', () => {
    expect([...spanish.keys()].sort()).toEqual(english.map((leaf) => leaf.path).sort());
  });

  it('uses the same kind of entry (text or function) and arity in both languages', () => {
    for (const { path, value } of english) {
      const other = spanish.get(path);
      expect(typeof other, path).toBe(typeof value);
      if (typeof value === 'function' && typeof other === 'function') {
        expect(other.length, path).toBe(value.length);
      }
    }
  });

  it('never leaves a message empty', () => {
    for (const dictionary of [en, es]) {
      for (const { path, value } of leaves(dictionary)) {
        const text = render(value);
        expect(typeof text, path).toBe('string');
        expect(String(text).trim(), path).not.toBe('');
      }
    }
  });

  it('serves each supported locale', () => {
    expect(LOCALES.map((locale) => getDictionary(locale))).toEqual([en, es]);
  });

  it('pluralizes in both languages', () => {
    expect([en.count.tracks(1), en.count.tracks(3)]).toEqual(['1 track', '3 tracks']);
    expect([es.count.tracks(1), es.count.tracks(3)]).toEqual(['1 canción', '3 canciones']);
  });
});
