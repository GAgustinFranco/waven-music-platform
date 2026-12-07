import { PaymentProviderError } from '../payment-provider.js';
import { SubscriptionStatus } from '../subscription.entity.js';
import {
  cardPaymentResult,
  isOrderId,
  MercadoPagoCheckoutProProvider,
  orderToUpdate,
  paymentToUpdate,
} from './mercadopago-checkout-pro.provider.js';
import { type MercadoPagoClient } from './mercadopago.client.js';
import { preapprovalToUpdate } from './mercadopago-preapproval.provider.js';

const SUBSCRIPTION_ID = '3f2b8c1d-4e5a-4b6c-9d7e-8f9a0b1c2d3e';

describe('preapprovalToUpdate', () => {
  it('sets the period to the next charge while authorized', () => {
    expect(
      preapprovalToUpdate({
        id: 'pre-1',
        status: 'authorized',
        external_reference: SUBSCRIPTION_ID,
        next_payment_date: '2026-12-21T12:00:00.000-03:00',
      }),
    ).toEqual({
      subscriptionId: SUBSCRIPTION_ID,
      status: SubscriptionStatus.Authorized,
      period: { kind: 'set', until: new Date('2026-12-21T15:00:00.000Z') },
    });
  });

  it('keeps the period when cancelled', () => {
    expect(
      preapprovalToUpdate({
        status: 'cancelled',
        external_reference: SUBSCRIPTION_ID,
        next_payment_date: '2026-12-21T12:00:00.000-03:00',
      }),
    ).toMatchObject({ status: SubscriptionStatus.Cancelled, period: { kind: 'keep' } });
  });

  it.each([
    [{ status: 'authorized', external_reference: 'not-ours' }],
    [{ status: 'finished', external_reference: SUBSCRIPTION_ID }],
    [{ status: 'authorized' }],
  ])('ignores %j', (resource) => {
    expect(preapprovalToUpdate(resource)).toBeNull();
  });
});

describe('paymentToUpdate', () => {
  it('extends the period by 30 days for an approved payment', () => {
    expect(
      paymentToUpdate({ id: 123, status: 'approved', external_reference: SUBSCRIPTION_ID }),
    ).toEqual({
      subscriptionId: SUBSCRIPTION_ID,
      status: SubscriptionStatus.Authorized,
      period: { kind: 'extend', days: 30, paymentId: '123' },
    });
  });

  it('ends access after a refund', () => {
    expect(
      paymentToUpdate({ id: 123, status: 'refunded', external_reference: SUBSCRIPTION_ID }),
    ).toMatchObject({ status: SubscriptionStatus.Cancelled, period: { kind: 'end' } });
  });

  it.each(['pending', 'in_process', 'rejected'])('ignores a %s payment', (status) => {
    expect(paymentToUpdate({ id: 1, status, external_reference: SUBSCRIPTION_ID })).toBeNull();
  });
});

const ORDER_ID = 'ORD01J49MMW3SSBK5PSV3DFR32959';
const PAYMENT_ID = 'PAY01J67CQQH5904WDBVZEM4JMEP3';

/** An Orders API resource with its one card payment. */
const order = (status: string, payment: Record<string, unknown> = {}) => ({
  id: ORDER_ID,
  status,
  external_reference: SUBSCRIPTION_ID,
  transactions: { payments: [{ id: PAYMENT_ID, ...payment }] },
});

describe('orderToUpdate', () => {
  it('extends the period by 30 days for a processed order', () => {
    expect(orderToUpdate(order('processed', { status: 'processed' }))).toEqual({
      subscriptionId: SUBSCRIPTION_ID,
      status: SubscriptionStatus.Authorized,
      period: { kind: 'extend', days: 30, paymentId: PAYMENT_ID },
    });
  });

  it('ends access after a refund', () => {
    expect(orderToUpdate(order('refunded'))).toMatchObject({
      status: SubscriptionStatus.Cancelled,
      period: { kind: 'end' },
    });
  });

  it.each(['processing', 'action_required', 'failed', 'canceled'])(
    'ignores a %s order',
    (status) => {
      expect(orderToUpdate(order(status))).toBeNull();
    },
  );

  it('ignores an order of someone else', () => {
    expect(orderToUpdate({ ...order('processed'), external_reference: 'not-ours' })).toBeNull();
  });
});

describe('cardPaymentResult', () => {
  it('activates from a processed order', () => {
    expect(cardPaymentResult(order('processed', { status: 'processed' }), SUBSCRIPTION_ID)).toEqual(
      {
        status: 'approved',
        externalId: ORDER_ID,
        update: {
          subscriptionId: SUBSCRIPTION_ID,
          status: SubscriptionStatus.Authorized,
          period: { kind: 'extend', days: 30, paymentId: PAYMENT_ID },
        },
      },
    );
  });

  it.each(['processing', 'action_required'])('keeps a %s order pending', (status) => {
    expect(cardPaymentResult(order(status), SUBSCRIPTION_ID)).toEqual({
      status: 'pending',
      externalId: ORDER_ID,
    });
  });

  it("reports the payment's reason for a failed order", () => {
    expect(
      cardPaymentResult(
        {
          ...order('failed', { status: 'failed', status_detail: 'insufficient_amount' }),
          status_detail: 'failed',
        },
        SUBSCRIPTION_ID,
      ),
    ).toEqual({ status: 'rejected', externalId: ORDER_ID, detail: 'insufficient_amount' });
  });

  it('refuses a processed order of another subscription', () => {
    expect(() =>
      cardPaymentResult(
        { ...order('processed'), external_reference: '00000000-0000-4000-8000-000000000000' },
        SUBSCRIPTION_ID,
      ),
    ).toThrow(PaymentProviderError);
  });

  it('refuses an answer without an id', () => {
    expect(() => cardPaymentResult({ status: 'processed' }, SUBSCRIPTION_ID)).toThrow(
      PaymentProviderError,
    );
  });
});

describe('isOrderId', () => {
  it('tells card orders from preferences', () => {
    expect(isOrderId(ORDER_ID)).toBe(true);
    expect(isOrderId('202809963-920c288b-4ebb-40be-966f-700250fa5370')).toBe(false);
  });
});

describe('MercadoPagoCheckoutProProvider', () => {
  function setup(answer: Record<string, unknown> | null = {}) {
    const create = vi.fn().mockResolvedValue(answer);
    const find = vi.fn().mockResolvedValue(answer);
    const update = vi.fn().mockResolvedValue(undefined);
    const client = { create, find, update } as unknown as MercadoPagoClient;
    return { provider: new MercadoPagoCheckoutProProvider(client), create, find, update };
  }

  it('charges the card in one automatic order with our subscription as reference', async () => {
    const { provider, create } = setup(order('processed', { status: 'processed' }));

    const result = await provider.chargeCard({
      subscriptionId: SUBSCRIPTION_ID,
      amount: 2999,
      title: 'Waven Premium',
      payerEmail: 'payer@waven.test',
      token: 'card-token',
      paymentMethodId: 'master',
      paymentTypeId: 'credit_card',
      identification: { type: 'DNI', number: '12345678' },
    });

    expect(result.status).toBe('approved');
    expect(create).toHaveBeenCalledWith(
      '/v1/orders',
      {
        type: 'online',
        processing_mode: 'automatic',
        total_amount: '2999.00',
        external_reference: SUBSCRIPTION_ID,
        payer: {
          email: 'payer@waven.test',
          identification: { type: 'DNI', number: '12345678' },
        },
        transactions: {
          payments: [
            {
              amount: '2999.00',
              payment_method: {
                id: 'master',
                type: 'credit_card',
                token: 'card-token',
                installments: 1,
              },
            },
          ],
        },
      },
      SUBSCRIPTION_ID,
      [402],
    );
  });

  it('reads an order notification from the Orders API', async () => {
    const { provider, find } = setup(order('processed', { status: 'processed' }));

    const update = await provider.fetchUpdate('order', ORDER_ID);

    expect(find).toHaveBeenCalledWith(`/v1/orders/${ORDER_ID}`);
    expect(update?.status).toBe(SubscriptionStatus.Authorized);
  });

  it('syncs a pending card checkout by its order id', async () => {
    const { provider, find } = setup(null);

    expect(await provider.sync(SUBSCRIPTION_ID, ORDER_ID)).toBeNull();
    expect(find).toHaveBeenCalledWith(`/v1/orders/${ORDER_ID}`);
  });

  it('expires a preference but leaves a card order alone when cancelled', async () => {
    const { provider, update } = setup();

    await provider.cancel(ORDER_ID);
    expect(update).not.toHaveBeenCalled();

    await provider.cancel('1-pref');
    expect(update).toHaveBeenCalledWith(
      '/checkout/preferences/1-pref',
      expect.objectContaining({ expires: true }),
    );
  });
});
