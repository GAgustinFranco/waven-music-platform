import { describe, expect, it } from 'vitest';
import {
  type AppNotification,
  type NotificationsPage,
  unreadIds,
  withAllRead,
} from './notifications';

const notification = (id: string, readAt: string | null): AppNotification => ({
  id,
  type: 'welcome',
  data: null,
  readAt,
  createdAt: '2026-12-01T10:00:00.000Z',
});

const page = (items: AppNotification[], unreadCount: number): NotificationsPage => ({
  items,
  nextCursor: null,
  unreadCount,
  reminders: [{ type: 'verify-email' }],
});

describe('unreadIds', () => {
  it('lists the unread notifications of every loaded page, in order', () => {
    const pages = [
      page([notification('a', null), notification('b', '2026-12-01T11:00:00.000Z')], 2),
      page([notification('c', null)], 2),
    ];
    expect(unreadIds(pages)).toEqual(['a', 'c']);
  });

  it('is empty when everything is read', () => {
    expect(unreadIds([page([notification('a', '2026-12-01T11:00:00.000Z')], 0)])).toEqual([]);
    expect(unreadIds([])).toEqual([]);
  });
});

describe('withAllRead', () => {
  it('marks unread notifications read, keeps earlier read times and the reminders', () => {
    const earlier = '2026-12-01T11:00:00.000Z';
    const now = '2026-12-04T09:00:00.000Z';
    const result = withAllRead(page([notification('a', null), notification('b', earlier)], 1), now);
    expect(result.unreadCount).toBe(0);
    expect(result.items.map((item) => item.readAt)).toEqual([now, earlier]);
    expect(result.reminders).toEqual([{ type: 'verify-email' }]);
  });
});
