import { useAuthStore } from '@/stores/auth.store';

/**
 * The API runs on a free host that sleeps after 15 minutes idle and takes about a
 * minute to wake up (docs/SPEC.md, Assumptions). A request that crosses
 * SLOW_REQUEST_MS turns on the "waking up" notice, and a session restore that
 * fails polls `/health` for up to WAKE_DEADLINE_MS before giving up.
 */
export const SLOW_REQUEST_MS = 4_000;
export const WAKE_DEADLINE_MS = 90_000;
const POLL_DELAYS_MS = [2_000, 3_000, 5_000];

let slowRequests = 0;

function setSlow(delta: number) {
  slowRequests = Math.max(0, slowRequests + delta);
  const slow = slowRequests > 0;
  if (useAuthStore.getState().apiSlow !== slow) {
    useAuthStore.getState().setApiSlow(slow);
  }
}

/** Starts timing a request; call the returned function once it settles. */
export function beginRequest(): () => void {
  let crossed = false;
  const timer = setTimeout(() => {
    crossed = true;
    setSlow(1);
  }, SLOW_REQUEST_MS);
  let done = false;
  return () => {
    if (done) {
      return;
    }
    done = true;
    clearTimeout(timer);
    if (crossed) {
      setSlow(-1);
    }
  };
}

/** Times a promise like `beginRequest`. */
export async function trackSlow<T>(promise: Promise<T>): Promise<T> {
  const end = beginRequest();
  try {
    return await promise;
  } finally {
    end();
  }
}

/**
 * True when the response really comes from the API: while it boots, the host may
 * answer with its own HTML page or the web proxy with a 502.
 */
export function isApiResponse(response: Response): boolean {
  return response.headers.get('content-type')?.includes('application/json') ?? false;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Polls `/health` until the API answers or the deadline passes. */
export async function waitForApi(deadlineMs = WAKE_DEADLINE_MS): Promise<boolean> {
  const end = beginRequest();
  const startedAt = Date.now();
  try {
    for (let attempt = 0; ; attempt += 1) {
      try {
        const remaining = deadlineMs - (Date.now() - startedAt);
        const response = await fetch('/api/health', {
          cache: 'no-store',
          signal: AbortSignal.timeout(Math.max(remaining, 1)),
        });
        if (response.ok && isApiResponse(response)) {
          return true;
        }
      } catch {
        // Still asleep, or the proxy gave up: try again below.
      }
      const delay = POLL_DELAYS_MS[Math.min(attempt, POLL_DELAYS_MS.length - 1)] ?? 5_000;
      if (Date.now() - startedAt + delay >= deadlineMs) {
        return false;
      }
      await sleep(delay);
    }
  } finally {
    end();
  }
}
