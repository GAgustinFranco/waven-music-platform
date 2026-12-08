import createClient, { type Middleware } from 'openapi-fetch';
import { useAuthStore } from '@/stores/auth.store';
import type { components, paths } from './schema';
import { beginRequest, isApiResponse, trackSlow, waitForApi } from './wake';

export type Me = components['schemas']['MeDto'];
export type AccessToken = components['schemas']['AccessTokenDto'];

/** Every request goes through the Next.js `/api` rewrite, so cookies stay first-party. */
export const API_BASE_URL = '/api';

/** The API rejects cookie-authenticated calls without it (CSRF defense). */
export const CSRF_HEADERS = { 'X-Requested-With': 'fetch' };

let refreshInFlight: Promise<string | null> | null = null;

/** Serializes refreshes across tabs, which share the cookie jar. */
function withCrossTabLock<T>(task: () => Promise<T>): Promise<T> {
  if (typeof navigator === 'undefined' || !('locks' in navigator)) {
    return task();
  }
  return navigator.locks.request('waven-refresh', task);
}

/**
 * Trades the httpOnly refresh cookie for a new access token. The API rotates the
 * cookie on every call and treats a replayed token as theft, so parallel refreshes
 * must never send the same cookie: callers in this tab share one request, and
 * tabs take turns through a Web Lock (the next one sends the rotated cookie).
 */
export function refreshAccessToken(): Promise<string | null> {
  refreshInFlight ??= (async () => {
    try {
      let outcome = await requestRefresh();
      // While restoring the session, a sleeping API gets the time it needs to wake up.
      if (
        outcome === 'down' &&
        useAuthStore.getState().status === 'unknown' &&
        (await waitForApi())
      ) {
        outcome = await requestRefresh();
      }
      if (outcome === 'down') {
        // The session may still be valid: a signed-in user keeps their state, and a
        // restore is marked unreachable.
        useAuthStore.getState().markUnreachable();
        return null;
      }
      if (outcome === 'rejected') {
        useAuthStore.getState().clear();
        return null;
      }
      useAuthStore.getState().setAccessToken(outcome.accessToken);
      return outcome.accessToken;
    } finally {
      refreshInFlight = null;
    }
  })();
  return refreshInFlight;
}

/**
 * A refresh sent while the API boots can hang with no answer at all, which would
 * leave the page loading forever; past this it counts as `down`, so the session
 * restore polls `/health` and tries again.
 */
export const REFRESH_TIMEOUT_MS = 20_000;

/** `fetch` that aborts after `ms`; a timer, not `AbortSignal.timeout`, so tests can fake it. */
async function fetchWithTimeout(input: string, init: RequestInit, ms: number): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    return await fetch(input, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

/** One refresh call: `down` when the API (or the proxy in front of it) did not answer. */
async function requestRefresh(): Promise<AccessToken | 'rejected' | 'down'> {
  try {
    const response = await trackSlow(
      withCrossTabLock(() =>
        fetchWithTimeout(
          `${API_BASE_URL}/auth/refresh`,
          { method: 'POST', headers: CSRF_HEADERS, credentials: 'same-origin' },
          REFRESH_TIMEOUT_MS,
        ),
      ),
    );
    if (response.status >= 500 || !isApiResponse(response)) {
      return 'down';
    }
    if (!response.ok) {
      return 'rejected';
    }
    return (await response.json()) as AccessToken;
  } catch {
    return 'down';
  }
}

export async function logout(): Promise<void> {
  try {
    await fetch(`${API_BASE_URL}/auth/logout`, {
      method: 'POST',
      headers: CSRF_HEADERS,
      credentials: 'same-origin',
    });
  } finally {
    useAuthStore.getState().clear();
  }
}

const isAuthRoute = (schemaPath: string) => schemaPath.startsWith('/auth/');

// Copies of outgoing requests, so a request can be replayed after a refresh.
const pendingRetries = new Map<string, Request>();

/** Adds the Bearer token, and on a 401 refreshes once and replays the request. */
const authMiddleware: Middleware = {
  onRequest({ request, schemaPath, id }) {
    if (isAuthRoute(schemaPath)) {
      return request;
    }
    const token = useAuthStore.getState().accessToken;
    if (token) {
      request.headers.set('Authorization', `Bearer ${token}`);
    }
    pendingRetries.set(id, request.clone());
    return request;
  },
  async onResponse({ response, schemaPath, id }) {
    const original = pendingRetries.get(id);
    pendingRetries.delete(id);
    if (response.status !== 401 || !original || isAuthRoute(schemaPath)) {
      return response;
    }

    const token = await refreshAccessToken();
    if (!token) {
      return response;
    }
    const retry = new Request(original);
    retry.headers.set('Authorization', `Bearer ${token}`);
    return fetch(retry);
  },
  onError({ id }) {
    pendingRetries.delete(id);
  },
};

const pendingTimers = new Map<string, () => void>();

/**
 * Times reads and sign-in calls so a slow one shows the "waking up" notice. Other
 * writes, like uploads, are slow on their own and are left out.
 */
const wakeMiddleware: Middleware = {
  onRequest({ request, schemaPath, id }) {
    if (request.method === 'GET' || isAuthRoute(schemaPath)) {
      pendingTimers.set(id, beginRequest());
    }
    return request;
  },
  onResponse({ id }) {
    pendingTimers.get(id)?.();
    pendingTimers.delete(id);
  },
  onError({ id }) {
    pendingTimers.get(id)?.();
    pendingTimers.delete(id);
  },
};

export const api = createClient<paths>({ baseUrl: API_BASE_URL, credentials: 'same-origin' });
api.use(wakeMiddleware, authMiddleware);
