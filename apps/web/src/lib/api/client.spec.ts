import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useAuthStore } from '@/stores/auth.store';
import { REFRESH_TIMEOUT_MS, refreshAccessToken } from './client';
import { SLOW_REQUEST_MS, WAKE_DEADLINE_MS } from './wake';

const fetchMock = vi.fn<typeof fetch>();

const jsonResponse = (status: number, body: unknown = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });

describe('refreshAccessToken', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
    // No Web Locks: refresh directly.
    vi.stubGlobal('navigator', {});
    useAuthStore.setState({ accessToken: null, status: 'unknown', apiSlow: false });
  });

  afterEach(() => {
    fetchMock.mockReset();
    vi.unstubAllGlobals();
  });

  it('stores the new access token', async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, { accessToken: 'token-1' }));

    await expect(refreshAccessToken()).resolves.toBe('token-1');
    expect(useAuthStore.getState()).toMatchObject({
      accessToken: 'token-1',
      status: 'authenticated',
    });
  });

  it('signs the user out when the API rejects the refresh cookie', async () => {
    fetchMock.mockResolvedValue(jsonResponse(401, { statusCode: 401, code: 'UNAUTHORIZED' }));

    await expect(refreshAccessToken()).resolves.toBeNull();
    expect(useAuthStore.getState().status).toBe('anonymous');
  });

  describe('while the API is down', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('marks the API unreachable on a server error instead of signing out', async () => {
      fetchMock.mockImplementation(() => Promise.resolve(jsonResponse(500)));

      const result = refreshAccessToken();
      await vi.advanceTimersByTimeAsync(WAKE_DEADLINE_MS);

      await expect(result).resolves.toBeNull();
      expect(useAuthStore.getState().status).toBe('unreachable');
    });

    it('marks the API unreachable on a network error', async () => {
      fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));

      const result = refreshAccessToken();
      await vi.advanceTimersByTimeAsync(WAKE_DEADLINE_MS);

      await expect(result).resolves.toBeNull();
      expect(useAuthStore.getState().status).toBe('unreachable');
    });

    it('waits for a sleeping API to wake up and then restores the session', async () => {
      const proxyError = () => new Response('Bad Gateway', { status: 502 });
      const loadingPage = () =>
        new Response('<html>Waking up</html>', { headers: { 'content-type': 'text/html' } });
      fetchMock
        // The proxy holds the first refresh while the host boots, then gives up.
        .mockImplementationOnce(
          () => new Promise((resolve) => setTimeout(() => resolve(proxyError()), 5_000)),
        )
        .mockResolvedValueOnce(loadingPage()) // health
        .mockResolvedValueOnce(jsonResponse(200, { status: 'ok' })) // health
        .mockResolvedValueOnce(jsonResponse(200, { accessToken: 'token-2' })); // refresh

      const result = refreshAccessToken();
      await vi.advanceTimersByTimeAsync(SLOW_REQUEST_MS);
      expect(useAuthStore.getState()).toMatchObject({ status: 'unknown', apiSlow: true });
      await vi.advanceTimersByTimeAsync(10_000);

      await expect(result).resolves.toBe('token-2');
      expect(useAuthStore.getState()).toMatchObject({ status: 'authenticated', apiSlow: false });
      expect(fetchMock.mock.calls.map(([input]) => String(input))).toEqual([
        '/api/auth/refresh',
        '/api/health',
        '/api/health',
        '/api/auth/refresh',
      ]);
    });

    it('gives up on a refresh that never answers and tries again once the API is up', async () => {
      fetchMock
        // The proxy holds the first refresh open with no answer while the host boots.
        .mockImplementationOnce(
          (_input, init) =>
            new Promise((_resolve, reject) =>
              init?.signal?.addEventListener('abort', () =>
                reject(new DOMException('Aborted', 'AbortError')),
              ),
            ),
        )
        .mockResolvedValueOnce(jsonResponse(200, { status: 'ok' })) // health
        .mockResolvedValueOnce(jsonResponse(200, { accessToken: 'token-3' })); // refresh

      const result = refreshAccessToken();
      await vi.advanceTimersByTimeAsync(REFRESH_TIMEOUT_MS);

      await expect(result).resolves.toBe('token-3');
      expect(useAuthStore.getState().status).toBe('authenticated');
      expect(fetchMock.mock.calls.map(([input]) => String(input))).toEqual([
        '/api/auth/refresh',
        '/api/health',
        '/api/auth/refresh',
      ]);
    });
  });

  it('keeps a signed-in user signed in when a later refresh cannot reach the API', async () => {
    useAuthStore.setState({ accessToken: 'old', status: 'authenticated' });
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));

    await refreshAccessToken();
    expect(useAuthStore.getState()).toMatchObject({ accessToken: 'old', status: 'authenticated' });
  });
});

describe('useAuthStore.retry', () => {
  it('goes back to unknown only from unreachable', () => {
    useAuthStore.setState({ accessToken: null, status: 'unreachable' });
    useAuthStore.getState().retry();
    expect(useAuthStore.getState().status).toBe('unknown');

    useAuthStore.setState({ accessToken: null, status: 'anonymous' });
    useAuthStore.getState().retry();
    expect(useAuthStore.getState().status).toBe('anonymous');
  });
});
