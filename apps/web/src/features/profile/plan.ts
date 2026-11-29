import type { Me } from '@/lib/api/client';
import type { Dictionary } from '@/lib/i18n/dictionaries';

export const DISPLAY_NAME_MAX = 50;

export interface PlanUsage {
  label: string;
  /** "3 of 5", "7 (unlimited)"… */
  value: string;
  /** The used count `value` starts with (null while unknown), so it can be animated. */
  count: number | null;
  /** `value` after the count: " of 5", " (unlimited)"… (all of it when `count` is null). */
  rest: string;
  /** 0–1 when the plan caps it, for a meter; null when unlimited. */
  ratio: number | null;
}

export const planName = (plan: Me['plan']) => (plan === 'premium' ? 'Premium' : 'Free');

/** What the plan allows and how much of it is used (SPEC §2), for the profile page. */
export function describePlan(limits: Me['limits'], playlistCount: number | null, t: Dictionary) {
  const max = limits.maxPlaylists;
  const used = playlistCount ?? 0;
  const rest =
    max === null
      ? playlistCount === null
        ? t.profile.unlimited
        : t.profile.unlimitedSuffix
      : playlistCount === null
        ? t.profile.upTo(max)
        : t.profile.ofMax(max);
  const playlists: PlanUsage = {
    label: t.library.playlists,
    value: playlistCount === null ? rest : `${used}${rest}`,
    count: playlistCount,
    rest,
    ratio: max === null || playlistCount === null ? null : Math.min(used / max, 1),
  };
  return {
    playlists,
    themes: limits.themes ? t.profile.allThemes : t.profile.classicOnly,
    atLimit: max !== null && playlistCount !== null && used >= max,
  };
}

/** Client-side mirror of `UpdateMeDto`: trimmed, 1–50 characters. */
export function validateDisplayName(value: string, t: Dictionary): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return t.profile.nameEmpty;
  }
  if (trimmed.length > DISPLAY_NAME_MAX) {
    return t.profile.nameTooLong(DISPLAY_NAME_MAX);
  }
  return null;
}
