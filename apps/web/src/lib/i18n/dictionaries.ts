import { en } from './messages/en';
import { es } from './messages/es';
import type { Locale } from './locale';

export type { Dictionary } from './messages/en';

const DICTIONARIES = { en, es } as const;

export const getDictionary = (locale: Locale) => DICTIONARIES[locale];
