import { describe, expect, it } from 'vitest';
import { authErrorFromApi, validateAuthForm } from './auth';
import { ApiError } from './queries';
import { en } from '@/lib/i18n/messages/en';
import { es } from '@/lib/i18n/messages/es';

const valid = { email: 'fan@example.com', password: 'long enough', displayName: 'Fan' };

describe('validateAuthForm', () => {
  it('accepts valid values', () => {
    expect(validateAuthForm('sign-up', valid, en)).toEqual({});
    expect(validateAuthForm('sign-in', valid, en)).toEqual({});
  });

  it('asks for an email and a valid one', () => {
    expect(validateAuthForm('sign-in', { ...valid, email: '  ' }, en).email).toBe(
      'Enter your email.',
    );
    expect(validateAuthForm('sign-in', { ...valid, email: 'fan@' }, en).email).toMatch(
      /valid email/,
    );
  });

  it('only enforces the minimum password length on sign-up', () => {
    const short = { ...valid, password: 'short' };
    expect(validateAuthForm('sign-up', short, en).password).toBe('Use at least 8 characters.');
    expect(validateAuthForm('sign-in', short, en)).toEqual({});
  });

  it('asks for a display name only on sign-up', () => {
    const noName = { ...valid, displayName: ' ' };
    expect(validateAuthForm('sign-up', noName, en).displayName).toBeDefined();
    expect(validateAuthForm('sign-in', noName, en)).toEqual({});
  });
});

describe('authErrorFromApi', () => {
  it('keeps the login error generic', () => {
    expect(authErrorFromApi(new ApiError(401, 'INVALID_CREDENTIALS', 'x'), en)).toEqual({
      form: 'Invalid email or password.',
    });
  });

  it('puts a taken email next to the email field', () => {
    expect(authErrorFromApi(new ApiError(409, 'EMAIL_IN_USE', 'x'), en).email).toMatch(/Sign in/);
  });

  it('explains rate limits and outages', () => {
    expect(authErrorFromApi(new ApiError(429, 'TOO_MANY_REQUESTS', 'x'), en).form).toMatch(/Wait/);
    expect(authErrorFromApi(new ApiError(502, 'HTTP_ERROR', 'x'), en).form).toMatch(/can’t reach/);
    expect(authErrorFromApi(new TypeError('fetch failed'), en).form).toMatch(/can’t reach/);
  });

  it('speaks Spanish', () => {
    expect(authErrorFromApi(new ApiError(401, 'INVALID_CREDENTIALS', 'x'), es).form).toBe(
      'El email o la contraseña no son correctos.',
    );
  });
});
