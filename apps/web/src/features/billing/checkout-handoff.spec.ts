import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { type HandoffChannel, requestHandoff, takeOverReturns } from './checkout-handoff';

type Listener = (event: { data: unknown }) => void;

/** An in-memory bus: like BroadcastChannel, a message reaches every other end. */
function createBus() {
  const ends: Set<Listener>[] = [];
  const open = (): HandoffChannel & { listeners: Set<Listener> } => {
    const listeners = new Set<Listener>();
    ends.push(listeners);
    return {
      listeners,
      postMessage: (message) => {
        for (const other of ends) {
          if (other !== listeners) {
            other.forEach((listener) => listener({ data: message }));
          }
        }
      },
      addEventListener: (_type, listener) => listeners.add(listener),
      removeEventListener: (_type, listener) => listeners.delete(listener),
    };
  };
  return { open };
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('checkout hand-off', () => {
  it('lets an open Premium page take over the returning tab', async () => {
    const bus = createBus();
    const premium = bus.open();
    const returning = bus.open();
    const onReturn = vi.fn();
    takeOverReturns(premium, onReturn);

    await expect(requestHandoff(returning, 'a')).resolves.toBe(true);
    expect(onReturn).toHaveBeenCalledTimes(1);
    expect(returning.listeners.size).toBe(0);
  });

  it('keeps the returning tab when nobody answers in time', async () => {
    const returning = createBus().open();
    const result = requestHandoff(returning, 'a', 800);
    await vi.advanceTimersByTimeAsync(800);
    await expect(result).resolves.toBe(false);
    expect(returning.listeners.size).toBe(0);
  });

  it('ignores answers meant for another tab and unrelated messages', async () => {
    const bus = createBus();
    const other = bus.open();
    const returning = bus.open();
    const result = requestHandoff(returning, 'a', 800);
    other.postMessage({ type: 'taken', id: 'b' });
    (other.postMessage as (message: unknown) => void)('noise');
    await vi.advanceTimersByTimeAsync(800);
    await expect(result).resolves.toBe(false);
  });

  it('stops answering after cleanup', async () => {
    const bus = createBus();
    const premium = bus.open();
    const onReturn = vi.fn();
    takeOverReturns(premium, onReturn)();

    const result = requestHandoff(bus.open(), 'a', 800);
    await vi.advanceTimersByTimeAsync(800);
    await expect(result).resolves.toBe(false);
    expect(onReturn).not.toHaveBeenCalled();
  });
});
