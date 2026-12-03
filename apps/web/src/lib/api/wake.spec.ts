import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useAuthStore } from '@/stores/auth.store';
import { beginRequest, SLOW_REQUEST_MS, waitForApi } from './wake';

const fetchMock = vi.fn<typeof fetch>();
const slow = () => useAuthStore.getState().apiSlow;

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('fetch', fetchMock);
  useAuthStore.setState({ apiSlow: false });
});

afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('beginRequest', () => {
  it('flags only requests slower than the threshold', async () => {
    const fast = beginRequest();
    await vi.advanceTimersByTimeAsync(SLOW_REQUEST_MS - 1);
    fast();
    await vi.advanceTimersByTimeAsync(SLOW_REQUEST_MS);
    expect(slow()).toBe(false);
  });

  it('stays on until every slow request settles', async () => {
    const first = beginRequest();
    const second = beginRequest();
    await vi.advanceTimersByTimeAsync(SLOW_REQUEST_MS);
    expect(slow()).toBe(true);

    first();
    first();
    expect(slow()).toBe(true);
    second();
    expect(slow()).toBe(false);
  });
});

describe('waitForApi', () => {
  it('gives up after the deadline', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));

    const result = waitForApi(10_000);
    await vi.advanceTimersByTimeAsync(10_000);

    await expect(result).resolves.toBe(false);
    expect(slow()).toBe(false);
  });

  it('ignores answers that do not come from the API', async () => {
    fetchMock
      .mockResolvedValueOnce(new Response('Bad Gateway', { status: 502 }))
      .mockResolvedValueOnce(
        new Response('{"status":"ok"}', { headers: { 'content-type': 'application/json' } }),
      );

    const result = waitForApi();
    await vi.advanceTimersByTimeAsync(2_000);

    await expect(result).resolves.toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
