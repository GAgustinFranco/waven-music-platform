import { getDictionary, type Dictionary } from '@/lib/i18n/dictionaries';
import { LOCALES } from '@/lib/i18n/locale';

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** "My Playlist #n" in any language the app speaks, built from the dictionaries. */
const DEFAULT_NAMES = LOCALES.map((locale) => {
  const [before = '', after = ''] = getDictionary(locale).library.defaultName(0).split('0');
  return new RegExp(`^${escape(before)}(\\d+)${escape(after)}$`);
});

/**
 * The name to show for a playlist. Default names ("My Playlist #3", "Mi playlist #3")
 * are stored in the language they were created in, so they are shown in the active
 * one instead; any other name is the user's and is shown exactly as typed.
 */
export function playlistDisplayName(name: string, t: Dictionary): string {
  for (const pattern of DEFAULT_NAMES) {
    const match = pattern.exec(name);
    if (match?.[1]) {
      return t.library.defaultName(Number(match[1]));
    }
  }
  return name;
}
