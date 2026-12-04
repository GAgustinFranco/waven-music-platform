/**
 * Hand-off between the checkout tab and the tab that opened it. Mercado Pago
 * sends the buyer back to Waven inside the checkout tab, which would leave the
 * app open twice: the returning tab asks over a BroadcastChannel whether a
 * Premium page is still open, that page answers and shows the result itself,
 * and the returning tab closes (docs/SPEC.md, Assumptions).
 */
export const CHECKOUT_CHANNEL = 'waven:checkout';

/** How long the returning tab waits for an answer before showing the result itself. */
export const HANDOFF_TIMEOUT_MS = 800;

/** Set on the return URL by the tab that took over, so it does not ask again. */
export const TAKEN_PARAM = 'taken';

type HandoffMessage = { type: 'returned'; id: string } | { type: 'taken'; id: string };

/** The part of `BroadcastChannel` the hand-off needs (a fake in tests). */
export interface HandoffChannel {
  postMessage(message: HandoffMessage): void;
  addEventListener(type: 'message', listener: (event: { data: unknown }) => void): void;
  removeEventListener(type: 'message', listener: (event: { data: unknown }) => void): void;
}

function isHandoffMessage(data: unknown): data is HandoffMessage {
  if (typeof data !== 'object' || data === null) {
    return false;
  }
  const { type, id } = data as Record<string, unknown>;
  return (type === 'returned' || type === 'taken') && typeof id === 'string';
}

/**
 * In the returning tab: announces the return and resolves `true` when another
 * tab takes it over, or `false` after `timeoutMs` with no answer.
 */
export function requestHandoff(
  channel: HandoffChannel,
  id: string,
  timeoutMs = HANDOFF_TIMEOUT_MS,
): Promise<boolean> {
  return new Promise((resolve) => {
    const listener = (event: { data: unknown }) => {
      if (isHandoffMessage(event.data) && event.data.type === 'taken' && event.data.id === id) {
        finish(true);
      }
    };
    const timer = setTimeout(() => finish(false), timeoutMs);
    function finish(taken: boolean) {
      clearTimeout(timer);
      channel.removeEventListener('message', listener);
      resolve(taken);
    }
    channel.addEventListener('message', listener);
    channel.postMessage({ type: 'returned', id });
  });
}

/**
 * In the Premium page: answers every returning checkout tab and calls
 * `onReturn`. Returns the cleanup.
 */
export function takeOverReturns(channel: HandoffChannel, onReturn: () => void): () => void {
  const listener = (event: { data: unknown }) => {
    if (isHandoffMessage(event.data) && event.data.type === 'returned') {
      channel.postMessage({ type: 'taken', id: event.data.id });
      onReturn();
    }
  };
  channel.addEventListener('message', listener);
  return () => channel.removeEventListener('message', listener);
}
