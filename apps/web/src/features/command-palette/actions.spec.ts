import { describe, expect, it } from 'vitest';
import { filterActions, isPaletteShortcut, PALETTE_ACTIONS } from './actions';

const ids = (query: string, isAdmin = false) =>
  filterActions(PALETTE_ACTIONS, query, isAdmin).map((action) => action.id);

describe('filterActions', () => {
  it('lists every page but the admin panel when the query is empty', () => {
    expect(ids('')).not.toContain('admin');
    expect(ids('   ')).toHaveLength(PALETTE_ACTIONS.length - 1);
  });

  it('shows the admin panel to admins only', () => {
    expect(ids('admin')).toEqual([]);
    expect(ids('admin', true)).toEqual(['admin']);
  });

  it('matches the start of any word in the label or keywords', () => {
    expect(ids('liked')).toEqual(['favorites']);
    expect(ids('songs')).toEqual(['favorites']);
    expect(ids('liked so')).toEqual(['favorites']);
    expect(ids('upgrade')).toEqual(['premium']);
    expect(ids('ked')).toEqual([]);
  });

  it('ignores case and accents', () => {
    expect(ids('HISTÓRY')).toEqual(['history']);
  });
});

const key = (overrides: Partial<Parameters<typeof isPaletteShortcut>[0]>) => ({
  key: 'k',
  ctrlKey: false,
  metaKey: false,
  altKey: false,
  shiftKey: false,
  defaultPrevented: false,
  ...overrides,
});

describe('isPaletteShortcut', () => {
  it('accepts Ctrl+K and ⌘K, even in text fields', () => {
    expect(isPaletteShortcut(key({ ctrlKey: true }), false)).toBe(true);
    expect(isPaletteShortcut(key({ metaKey: true }), true)).toBe(true);
    expect(isPaletteShortcut(key({ key: 'K', ctrlKey: true }), false)).toBe(true);
  });

  it('rejects K without a modifier or with Alt/Shift', () => {
    expect(isPaletteShortcut(key({}), false)).toBe(false);
    expect(isPaletteShortcut(key({ ctrlKey: true, altKey: true }), false)).toBe(false);
    expect(isPaletteShortcut(key({ ctrlKey: true, shiftKey: true }), false)).toBe(false);
  });

  it('accepts "/" only outside text fields', () => {
    expect(isPaletteShortcut(key({ key: '/' }), false)).toBe(true);
    expect(isPaletteShortcut(key({ key: '/' }), true)).toBe(false);
  });

  it('leaves keys another handler already took', () => {
    expect(isPaletteShortcut(key({ ctrlKey: true, defaultPrevented: true }), false)).toBe(false);
  });
});
