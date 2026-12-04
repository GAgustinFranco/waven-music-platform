import { afterEach, describe, expect, it, vi } from 'vitest';
import { openCheckoutTab } from './checkout-tab';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('openCheckoutTab', () => {
  it('opens a blank tab cut off from this page and shows the loading text', () => {
    const tab = { opener: {}, document: { title: '', body: { textContent: '' } } };
    const open = vi.fn().mockReturnValue(tab);
    vi.stubGlobal('window', { open });

    expect(openCheckoutTab('Opening Mercado Pago…')).toBe(tab);
    expect(open).toHaveBeenCalledWith('', '_blank');
    expect(tab.opener).toBeNull();
    expect(tab.document.title).toBe('Opening Mercado Pago…');
    expect(tab.document.body.textContent).toBe('Opening Mercado Pago…');
  });

  it('returns null when the browser blocks the tab', () => {
    vi.stubGlobal('window', { open: vi.fn().mockReturnValue(null) });
    expect(openCheckoutTab('Opening Mercado Pago…')).toBeNull();
  });
});
