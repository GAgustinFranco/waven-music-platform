import { describe, expect, it } from 'vitest';
import type { Subscription } from '@/lib/api/billing';
import {
  checkoutOutcome,
  describeSubscription,
  formatPrice,
  planFeatures,
  planLabel,
  priceFormat,
} from './subscription';
import { en } from '@/lib/i18n/messages/en';
import { es } from '@/lib/i18n/messages/es';

const NOW = new Date('2026-11-21T12:00:00Z');

const subscription = (overrides: Partial<Subscription>): Subscription => ({
  id: 'sub-1',
  mode: 'preapproval',
  status: 'authorized',
  amount: 2999,
  currency: 'ARS',
  currentPeriodEnd: '2026-12-21T12:00:00.000Z',
  cancelledAt: null,
  createdAt: '2026-11-21T11:00:00.000Z',
  ...overrides,
});

describe('formatPrice', () => {
  it('drops decimals for whole amounts', () => {
    expect(formatPrice(2999, 'ARS', 'en')).toBe('ARS 2,999');
    expect(formatPrice(2999.5, 'ARS', 'en')).toBe('ARS 2,999.50');
  });
});

describe('priceFormat', () => {
  it('matches formatPrice, so the animated amount reads the same', () => {
    for (const amount of [0, 2999, 2999.5]) {
      const number = new Intl.NumberFormat('en-US', priceFormat(amount)).format(amount);
      expect(`ARS ${number}`).toBe(formatPrice(amount, 'ARS', 'en'));
    }
  });
});

describe('checkoutOutcome', () => {
  it('waits while the newest subscription is pending', () => {
    expect(
      checkoutOutcome({ plan: 'free', subscription: subscription({ status: 'pending' }) }),
    ).toBe('waiting');
  });

  it('reports Premium once the plan flips', () => {
    expect(checkoutOutcome({ plan: 'premium', subscription: subscription({}) })).toBe('premium');
  });

  it('reports an unfinished checkout otherwise', () => {
    expect(
      checkoutOutcome({ plan: 'free', subscription: subscription({ status: 'cancelled' }) }),
    ).toBe('not-completed');
    expect(checkoutOutcome({ plan: 'free', subscription: null })).toBe('not-completed');
  });
});

describe('describeSubscription', () => {
  it('shows the renewal date of an active subscription', () => {
    expect(describeSubscription(subscription({}), en, 'en', NOW)).toMatchObject({
      label: 'Active',
      tone: 'success',
      detail: 'Renews on December 21, 2026.',
      cancellable: true,
    });
  });

  it('says a onetime pass does not renew', () => {
    expect(describeSubscription(subscription({ mode: 'onetime' }), en, 'en', NOW).detail).toBe(
      'Premium until December 21, 2026. It doesn’t renew.',
    );
  });

  it('keeps Premium after cancelling until the period ends', () => {
    expect(
      describeSubscription(subscription({ status: 'cancelled' }), en, 'en', NOW),
    ).toMatchObject({
      label: 'Cancelled',
      detail: 'You keep Premium until December 21, 2026.',
      cancellable: false,
    });
    expect(
      describeSubscription(
        subscription({ status: 'cancelled', currentPeriodEnd: null }),
        en,
        'en',
        NOW,
      ).detail,
    ).toBe('You’re on the Free plan.');
  });

  it('lets a pending checkout be cancelled', () => {
    expect(
      describeSubscription(
        subscription({ status: 'pending', currentPeriodEnd: null }),
        en,
        'en',
        NOW,
      ),
    ).toMatchObject({ label: 'Waiting for payment', cancellable: true });
  });
});

describe('planFeatures', () => {
  it('lists theme switching as the Premium difference, with 320 kbps on both plans', () => {
    const free = planFeatures({ maxPlaylists: 5, streamQuality: 'high', themes: false }, en);
    const premium = planFeatures({ maxPlaylists: null, streamQuality: 'high', themes: true }, en);

    expect(free).toEqual([
      'Up to 5 playlists',
      'The classic Waven theme',
      'High-quality audio (320 kbps)',
      'Liked Songs and listening history',
    ]);
    expect(premium).toEqual([
      'Unlimited playlists',
      'Switch between themes and backdrops',
      'High-quality audio (320 kbps)',
      'Liked Songs and listening history',
    ]);
  });
});

describe('planLabel', () => {
  it('names the Free plan', () => {
    expect(planLabel('free', null, en, 'en')).toBe('Free plan');
  });

  it('names an active Premium plan', () => {
    expect(planLabel('premium', subscription({}), en, 'en')).toBe('Premium plan');
    expect(planLabel('premium', undefined, en, 'en')).toBe('Premium plan');
  });

  it('says when a cancelled Premium plan ends', () => {
    const cancelled = subscription({ status: 'cancelled', cancelledAt: NOW.toISOString() });
    expect(planLabel('premium', cancelled, en, 'en')).toBe('Premium plan · ends Dec 21');
    expect(planLabel('premium', cancelled, es, 'es')).toMatch(/^Plan Premium · termina el 21 dic/);
  });

  it('says Free once a cancelled subscription has ended', () => {
    const cancelled = subscription({ status: 'cancelled' });
    expect(planLabel('free', cancelled, en, 'en')).toBe('Free plan');
  });
});
