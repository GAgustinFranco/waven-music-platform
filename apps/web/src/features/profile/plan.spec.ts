import { describe, expect, it } from 'vitest';
import { en } from '@/lib/i18n/messages/en';
import { es } from '@/lib/i18n/messages/es';
import { describePlan, planName, validateDisplayName } from './plan';

describe('describePlan', () => {
  const free = { maxPlaylists: 5, streamQuality: 'high', themes: false } as const;
  const premium = { maxPlaylists: null, streamQuality: 'high', themes: true } as const;

  it('shows the Free usage against the cap', () => {
    expect(describePlan(free, 3, en)).toEqual({
      playlists: { label: 'Playlists', value: '3 of 5', count: 3, rest: ' of 5', ratio: 0.6 },
      themes: 'Classic only',
      atLimit: false,
    });
  });

  it('flags the limit and clamps the meter after a downgrade', () => {
    const plan = describePlan(free, 7, en);
    expect(plan.atLimit).toBe(true);
    expect(plan.playlists).toEqual({
      label: 'Playlists',
      value: '7 of 5',
      count: 7,
      rest: ' of 5',
      ratio: 1,
    });
  });

  it('has no meter for Premium', () => {
    expect(describePlan(premium, 12, en)).toEqual({
      playlists: {
        label: 'Playlists',
        value: '12 (unlimited)',
        count: 12,
        rest: ' (unlimited)',
        ratio: null,
      },
      themes: 'All themes',
      atLimit: false,
    });
  });

  it('falls back to the limit while the count is unknown', () => {
    expect(describePlan(free, null, en).playlists).toEqual({
      label: 'Playlists',
      value: 'Up to 5',
      count: null,
      rest: 'Up to 5',
      ratio: null,
    });
    expect(describePlan(premium, null, en).playlists.value).toBe('Unlimited');
  });

  it('speaks Spanish', () => {
    expect(describePlan(free, 3, es).playlists.value).toBe('3 de 5');
    expect(describePlan(premium, 2, es).themes).toBe('Todos los temas');
  });
});

describe('planName', () => {
  it('names both plans', () => {
    expect(planName('free')).toBe('Free');
    expect(planName('premium')).toBe('Premium');
  });
});

describe('validateDisplayName', () => {
  it('accepts a trimmed name of 1–50 characters', () => {
    expect(validateDisplayName('  Ada  ', en)).toBeNull();
    expect(validateDisplayName('a'.repeat(50), en)).toBeNull();
  });

  it('rejects blank and too long names', () => {
    expect(validateDisplayName('   ', en)).toMatch(/empty/);
    expect(validateDisplayName('a'.repeat(51), en)).toMatch(/50 characters/);
  });
});
