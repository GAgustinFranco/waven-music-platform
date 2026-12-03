import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';
import { proxy } from './proxy';

function visit(pathname: string, { signedIn }: { signedIn: boolean }) {
  const request = new NextRequest(new URL(pathname, 'https://waven.test'));
  if (signedIn) {
    request.cookies.set('waven_session', '1');
  }
  return proxy(request).headers.get('location');
}

describe('proxy', () => {
  it('sends visitors without a session to /login', () => {
    expect(visit('/library', { signedIn: false })).toBe('https://waven.test/login');
  });

  it('sends signed-in users away from /login', () => {
    expect(visit('/login', { signedIn: true })).toBe('https://waven.test/');
  });

  it.each(['/privacy', '/verify-email'])('leaves %s open with or without a session', (path) => {
    expect(visit(path, { signedIn: false })).toBeNull();
    expect(visit(path, { signedIn: true })).toBeNull();
  });
});
