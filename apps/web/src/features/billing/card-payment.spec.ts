import { describe, expect, it } from 'vitest';
import { en } from '@/lib/i18n/messages/en';
import { es } from '@/lib/i18n/messages/es';
import {
  brickInitialization,
  brickLocale,
  brickVariables,
  rejectionReason,
  toCardPayment,
} from './card-payment';
import { SANDBOX_CARD } from './sandbox-card';

describe('toCardPayment', () => {
  it('sends the token, the method, the card type and the payer ID', () => {
    expect(
      toCardPayment(
        {
          token: 'tok',
          payment_method_id: 'debvisa',
          payer: { identification: { type: 'DNI', number: '12345678' } },
        },
        { paymentTypeId: 'debit_card' },
      ),
    ).toEqual({
      token: 'tok',
      paymentMethodId: 'debvisa',
      paymentTypeId: 'debit_card',
      identification: { type: 'DNI', number: '12345678' },
    });
  });

  it('defaults to a credit card and leaves out an incomplete ID', () => {
    expect(
      toCardPayment({
        token: 'tok',
        payment_method_id: 'visa',
        payer: { identification: { type: 'DNI' } },
      }),
    ).toEqual({ token: 'tok', paymentMethodId: 'visa', paymentTypeId: 'credit_card' });
  });
});

describe('rejectionReason', () => {
  it('explains known rejections in both languages', () => {
    expect(rejectionReason('cc_rejected_insufficient_amount', en)).toBe(
      en.billing.card.reasons.insufficientAmount,
    );
    expect(rejectionReason('bad_filled_security_code', es)).toBe(
      es.billing.card.reasons.securityCode,
    );
  });

  it('falls back to a generic reason', () => {
    expect(rejectionReason('cc_rejected_high_risk', en)).toBe(en.billing.card.reasons.other);
    expect(rejectionReason(null, en)).toBe(en.billing.card.reasons.other);
  });
});

describe('brickInitialization', () => {
  const identification = { type: 'DNI', number: SANDBOX_CARD.document };

  it('prefills the email and the test buyer ID', () => {
    expect(brickInitialization(2999, 'fan@waven.test')).toEqual({
      amount: 2999,
      payer: { email: 'fan@waven.test', identification },
    });
  });

  it('leaves the email out while it is unknown', () => {
    expect(brickInitialization(2999)).toEqual({ amount: 2999, payer: { identification } });
  });
});

describe('brickLocale', () => {
  it('maps the app locale to the Brick one', () => {
    expect(brickLocale('es')).toBe('es-AR');
    expect(brickLocale('en')).toBe('en-US');
  });
});

describe('brickVariables', () => {
  it('passes the resolved theme tokens and skips missing ones', () => {
    const tokens: Record<string, string> = {
      '--text': ' #f4f4f8',
      '--accent': '#8b7bff',
      '--radius-md': '10px',
    };
    expect(brickVariables((name) => tokens[name] ?? '')).toEqual({
      textPrimaryColor: '#f4f4f8',
      baseColor: '#8b7bff',
      borderRadiusMedium: '10px',
    });
  });
});
