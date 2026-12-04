import { dateFormat, numberFormat } from '@/lib/format';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import type { Locale } from '@/lib/i18n/locale';
import type { BillingStatus, PlanOffer, Subscription } from '@/lib/api/billing';

/** What a plan includes, from its limits. Audio is 320 kbps on every plan. */
export function planFeatures(limits: PlanOffer['limits'], t: Dictionary): string[] {
  const copy = t.billing.features;
  return [
    limits.maxPlaylists === null ? copy.unlimited : copy.upTo(limits.maxPlaylists),
    limits.themes ? copy.themes : copy.classic,
    copy.audio,
    copy.library,
  ];
}

/** "ARS 2,999" ("ARS 2999" in Spanish): major units, no decimals when whole. */
export function formatPrice(amount: number, currency: string, locale: Locale): string {
  const number = numberFormat(locale, priceFormat(amount)).format(amount);
  return `${currency} ${number}`;
}

/** The number format behind `formatPrice`, for an animated amount. */
export function priceFormat(amount: number): {
  minimumFractionDigits: number;
  maximumFractionDigits: number;
} {
  return { minimumFractionDigits: Number.isInteger(amount) ? 0 : 2, maximumFractionDigits: 2 };
}

/** "December 21, 2026" in the user's time zone; null for a missing or invalid date. */
export function formatLongDate(iso: string | null, locale: Locale): string | null {
  if (!iso) {
    return null;
  }
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? null
    : dateFormat(locale, { year: 'numeric', month: 'long', day: 'numeric' }).format(date);
}

/**
 * The plan line of the account menu. A cancelled subscription keeps Premium
 * until its period ends, so the line says when it ends instead of only
 * "Premium plan".
 */
export function planLabel(
  plan: BillingStatus['plan'],
  subscription: Subscription | null | undefined,
  t: Dictionary,
  locale: Locale,
): string {
  if (plan !== 'premium') {
    return t.userMenu.freePlan;
  }
  const end =
    subscription?.status === 'cancelled' && subscription.currentPeriodEnd
      ? new Date(subscription.currentPeriodEnd)
      : null;
  if (!end || Number.isNaN(end.getTime())) {
    return t.userMenu.premiumPlan;
  }
  return t.userMenu.premiumEnds(dateFormat(locale, { day: 'numeric', month: 'short' }).format(end));
}

export type CheckoutOutcome = 'waiting' | 'premium' | 'not-completed';

/**
 * What `/billing/return` shows while it polls: Premium once the plan flips,
 * "not completed" when the newest subscription left `pending` without it (or
 * there is none), and waiting otherwise.
 */
export function checkoutOutcome(status: BillingStatus): CheckoutOutcome {
  if (status.plan === 'premium') {
    return 'premium';
  }
  return status.subscription?.status === 'pending' ? 'waiting' : 'not-completed';
}

export interface SubscriptionSummary {
  label: string;
  tone: 'success' | 'warning' | 'muted';
  /** One sentence about the period or what happens next. */
  detail: string;
  /** Whether the user can cancel it. */
  cancellable: boolean;
}

/** Labels for the profile's subscription card. */
export function describeSubscription(
  subscription: Subscription,
  t: Dictionary,
  locale: Locale,
  now = new Date(),
): SubscriptionSummary {
  const copy = t.billing.summary;
  const end = formatLongDate(subscription.currentPeriodEnd, locale);
  const ended =
    subscription.currentPeriodEnd !== null &&
    new Date(subscription.currentPeriodEnd).getTime() <= now.getTime();
  const recurring = subscription.mode === 'preapproval';

  switch (subscription.status) {
    case 'pending':
      return {
        label: copy.pendingLabel,
        tone: 'warning',
        detail: copy.pendingDetail,
        cancellable: true,
      };
    case 'authorized':
      if (ended || !end) {
        return {
          label: recurring ? copy.dueLabel : copy.expiredLabel,
          tone: 'warning',
          detail: recurring ? copy.dueDetail : copy.expiredDetail,
          cancellable: recurring,
        };
      }
      return {
        label: copy.activeLabel,
        tone: 'success',
        detail: recurring ? copy.renews(end) : copy.until(end),
        cancellable: true,
      };
    case 'paused':
      return {
        label: copy.pausedLabel,
        tone: 'warning',
        detail: copy.pausedDetail,
        cancellable: true,
      };
    case 'cancelled':
      return {
        label: copy.cancelledLabel,
        tone: 'muted',
        detail: end && !ended ? copy.keepUntil(end) : copy.onFree,
        cancellable: false,
      };
  }
}
