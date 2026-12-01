import { describe, expect, it } from 'vitest';
import { type HistoryEntry, type HistoryPage, withoutEntry } from './history';

const entry = (id: string) => ({ id }) as HistoryEntry;
const page = (ids: string[], nextCursor: string | null): HistoryPage => ({
  items: ids.map(entry),
  nextCursor,
});

describe('withoutEntry', () => {
  it('drops the entry from whichever page holds it and keeps the cursors', () => {
    const data = {
      pages: [page(['a', 'b'], 'b'), page(['c'], null)],
      pageParams: [null, 'b'],
    };

    const next = withoutEntry(data, 'b');

    expect(next.pages.map((p) => p.items.map((item) => item.id))).toEqual([['a'], ['c']]);
    expect(next.pages.map((p) => p.nextCursor)).toEqual(['b', null]);
    expect(next.pageParams).toEqual([null, 'b']);
    expect(data.pages[0]?.items).toHaveLength(2);
  });
});
