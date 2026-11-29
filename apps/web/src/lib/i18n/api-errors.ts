import { ApiError } from '@/lib/api/queries';
import type { Dictionary } from './dictionaries';

type ApiErrorCode = keyof Dictionary['apiErrors'];

const isKnownCode = (t: Dictionary, code: string): code is ApiErrorCode =>
  Object.hasOwn(t.apiErrors, code);

/**
 * A translated message for an API failure. The API answers in English with a
 * stable `code`; known codes are translated here and anything else falls back
 * to the caller's own message (never the raw English text).
 */
export function apiErrorMessage(error: unknown, t: Dictionary, fallback: string): string {
  return error instanceof ApiError && isKnownCode(t, error.code)
    ? t.apiErrors[error.code]
    : fallback;
}
