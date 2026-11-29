import { useAuthStore } from '@/stores/auth.store';
import { api, CSRF_HEADERS } from './client';
import { ApiError, toApiError } from './queries';
import type { components } from './schema';
import type { Dictionary } from '@/lib/i18n/dictionaries';

export type Credentials = components['schemas']['LoginDto'];
export type Registration = components['schemas']['RegisterDto'];

/** Mirrors the API rules in `RegisterDto`. */
export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 128;
export const DISPLAY_NAME_MAX_LENGTH = 50;

/** Signs in with an email and a password; the API also sets the refresh cookie. */
export async function signInWithPassword(body: Credentials): Promise<void> {
  const { data, error, response } = await api.POST('/auth/login', {
    body,
    params: { header: CSRF_HEADERS },
  });
  if (!data) {
    throw toApiError(error, response);
  }
  useAuthStore.getState().setAccessToken(data.accessToken);
}

/** Creates a password account and signs it in. */
export async function registerWithPassword(body: Registration): Promise<void> {
  const { data, error, response } = await api.POST('/auth/register', {
    body,
    params: { header: CSRF_HEADERS },
  });
  if (!data) {
    throw toApiError(error, response);
  }
  useAuthStore.getState().setAccessToken(data.accessToken);
}

/** Consumes the one-click token from the welcome email. Works signed in or out. */
export async function verifyEmail(token: string): Promise<void> {
  const { error, response } = await api.POST('/auth/verify-email', { body: { token } });
  if (!response.ok) {
    throw toApiError(error, response);
  }
}

export type AuthFormErrors = Partial<Record<'email' | 'password' | 'displayName' | 'form', string>>;

/** A deliberately loose check: the API has the final word. */
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Client-side checks shown inline before the request is sent. */
export function validateAuthForm(
  mode: 'sign-in' | 'sign-up',
  values: { email: string; password: string; displayName: string },
  t: Dictionary,
): AuthFormErrors {
  const copy = t.auth.errors;
  const errors: AuthFormErrors = {};
  const email = values.email.trim();
  if (!email) {
    errors.email = copy.emailRequired;
  } else if (!EMAIL_PATTERN.test(email)) {
    errors.email = copy.emailInvalid;
  }

  if (!values.password) {
    errors.password = copy.passwordRequired;
  } else if (mode === 'sign-up' && values.password.length < PASSWORD_MIN_LENGTH) {
    errors.password = copy.passwordShort(PASSWORD_MIN_LENGTH);
  } else if (values.password.length > PASSWORD_MAX_LENGTH) {
    errors.password = copy.passwordLong(PASSWORD_MAX_LENGTH);
  }

  if (mode === 'sign-up' && !values.displayName.trim()) {
    errors.displayName = copy.nameRequired;
  }
  return errors;
}

/** Turns an API failure into a message placed next to the field it is about. */
export function authErrorFromApi(error: unknown, t: Dictionary): AuthFormErrors {
  const copy = t.auth.errors;
  if (!(error instanceof ApiError) || error.statusCode >= 500) {
    return { form: copy.unreachable };
  }
  switch (error.code) {
    case 'INVALID_CREDENTIALS':
      return { form: copy.invalidCredentials };
    case 'EMAIL_IN_USE':
      return { email: copy.emailInUse };
    case 'TOO_MANY_REQUESTS':
      return { form: copy.tooMany };
    case 'BAD_REQUEST':
      return { form: copy.badRequest };
    default:
      return { form: copy.unknown };
  }
}
