import type { Dictionary } from '@/lib/i18n/dictionaries';
import type { Locale } from '@/lib/i18n/locale';
import type { AppNotification, Reminder } from '@/lib/api/notifications';

/** What a notification says. The API sends only the type and data; the copy lives here. */
export interface NotificationCopy {
  title: string;
  body: string;
  /** Where clicking the notification goes; null when there is nothing to open. */
  href: string | null;
}

export function describeNotification(
  notification: Pick<AppNotification, 'type'>,
  t: Dictionary,
): NotificationCopy {
  const copy = t.notifications.types;
  switch (notification.type) {
    case 'welcome':
      return {
        title: copy.welcomeTitle,
        body: copy.welcomeBody,
        href: '/',
      };
    case 'premium-activated':
      return {
        title: copy.premiumTitle,
        body: copy.premiumBody,
        href: '/profile',
      };
  }
}

export function describeReminder(
  reminder: Reminder,
  email: string | null,
  t: Dictionary,
): NotificationCopy {
  const copy = t.notifications.types;
  switch (reminder.type) {
    case 'verify-email':
      return {
        title: copy.verifyTitle,
        body: copy.verifyBody(email),
        href: null,
      };
  }
}

const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ['year', 365 * 24 * 3600],
  ['month', 30 * 24 * 3600],
  ['week', 7 * 24 * 3600],
  ['day', 24 * 3600],
  ['hour', 3600],
  ['minute', 60],
];

const relativeFormats = new Map<Locale, Intl.RelativeTimeFormat>();

function relativeFormat(locale: Locale): Intl.RelativeTimeFormat {
  let format = relativeFormats.get(locale);
  if (!format) {
    format = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
    relativeFormats.set(locale, format);
  }
  return format;
}

/** "just now", "5 minutes ago", "yesterday" ("hace 5 minutos", "ayer")… */
export function formatRelativeTime(
  iso: string,
  t: Dictionary,
  locale: Locale,
  now: Date = new Date(),
): string {
  const seconds = Math.round((new Date(iso).getTime() - now.getTime()) / 1000);
  for (const [unit, size] of UNITS) {
    if (Math.abs(seconds) >= size) {
      return relativeFormat(locale).format(Math.trunc(seconds / size), unit);
    }
  }
  return t.notifications.justNow;
}
