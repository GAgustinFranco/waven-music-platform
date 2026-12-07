import type { CardPayment } from '@/lib/api/billing';
import type { Dictionary } from '@/lib/i18n/messages/en';
import type { Locale } from '@/lib/i18n/locale';
import { SANDBOX_CARD } from './sandbox-card';

/** The part of the Card Payment Brick's `onSubmit` data the API needs. */
export interface BrickFormData {
  token: string;
  payment_method_id: string;
  payer?: { identification?: { type?: string; number?: string } };
}

/** The Brick's second `onSubmit` argument; only the payment type is used. */
export interface BrickAdditionalData {
  paymentTypeId?: string | null;
}

/**
 * Maps the Brick's form data to `POST /billing/payments`. The amount, the
 * installments and the payer's email are set by the API, never by the browser.
 */
export function toCardPayment(
  form: BrickFormData,
  additional?: BrickAdditionalData | null,
): CardPayment {
  const { type, number } = form.payer?.identification ?? {};
  return {
    token: form.token,
    paymentMethodId: form.payment_method_id,
    paymentTypeId: additional?.paymentTypeId === 'debit_card' ? 'debit_card' : 'credit_card',
    ...(type && number ? { identification: { type, number } } : {}),
  };
}

type Reasons = Dictionary['billing']['card']['reasons'];

/** Keys without the `cc_rejected_` prefix of `/v1/payments`; the Orders API omits it. */
const REASON_BY_DETAIL: Record<string, keyof Reasons> = {
  insufficient_amount: 'insufficientAmount',
  bad_filled_security_code: 'securityCode',
  bad_filled_date: 'expiry',
  bad_filled_other: 'details',
  bad_filled_card_number: 'details',
  bad_filled_card_data: 'details',
  call_for_authorize: 'callForAuthorize',
  duplicated_payment: 'duplicated',
};

/** Why Mercado Pago declined the card, from its `status_detail`. */
export function rejectionReason(statusDetail: string | null, t: Dictionary): string {
  const key = statusDetail
    ? REASON_BY_DETAIL[statusDetail.replace(/^cc_rejected_/, '')]
    : undefined;
  return t.billing.card.reasons[key ?? 'other'];
}

/**
 * The Brick's `initialization`: the amount, plus the email and the test buyer's
 * ID, which the Brick prefills. Card fields live in Mercado Pago's secure iframes
 * and cannot be. The API sets the payer's email itself; this one only saves typing.
 */
export function brickInitialization(amount: number, email?: string | null) {
  return {
    amount,
    payer: {
      ...(email ? { email } : {}),
      identification: { type: 'DNI', number: SANDBOX_CARD.document },
    },
  };
}

/** The Brick's own language for each app locale (Argentine Spanish, like the sandbox). */
export function brickLocale(locale: Locale): 'en-US' | 'es-AR' {
  return locale === 'es' ? 'es-AR' : 'en-US';
}

/** Brick CSS variable → the app's design token it takes its value from. */
const BRICK_TOKENS = {
  textPrimaryColor: '--text',
  textSecondaryColor: '--text-muted',
  inputBackgroundColor: '--surface-2',
  formBackgroundColor: '--surface',
  baseColor: '--accent',
  baseColorFirstVariant: '--accent-hover',
  baseColorSecondVariant: '--accent-hover',
  errorColor: '--danger',
  successColor: '--success',
  outlinePrimaryColor: '--border',
  outlineSecondaryColor: '--border',
  buttonTextColor: '--primary-foreground',
  borderRadiusMedium: '--radius-md',
  borderRadiusLarge: '--radius-lg',
} as const;

export type BrickVariables = Partial<Record<keyof typeof BRICK_TOKENS, string>>;

/**
 * The Brick draws its fields in Mercado Pago's iframes, which cannot read our
 * CSS variables, so the current theme's tokens are resolved and passed as
 * values. A token that resolves to nothing keeps the Brick's default.
 */
export function brickVariables(readToken: (name: string) => string): BrickVariables {
  const variables: BrickVariables = {};
  for (const [variable, token] of Object.entries(BRICK_TOKENS) as [
    keyof typeof BRICK_TOKENS,
    string,
  ][]) {
    const value = readToken(token).trim();
    if (value) {
      variables[variable] = value;
    }
  }
  return variables;
}
