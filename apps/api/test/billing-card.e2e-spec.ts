import request from 'supertest';
import {
  buildManifest,
  signManifest,
} from '../src/modules/billing/mercadopago/mercadopago-signature.js';
import {
  type CardPaymentInput,
  type CardPaymentResult,
  type CheckoutInput,
  type CheckoutSession,
  PAYMENT_PROVIDERS,
  type PaymentProvider,
  PaymentProviderError,
  type ProviderUpdate,
} from '../src/modules/billing/payment-provider.js';
import { PaymentMode, SubscriptionStatus } from '../src/modules/billing/subscription.entity.js';
import { MAIL_DRIVER } from '../src/modules/mail/mail.types.js';
import { type MemoryMailDriver } from '../src/modules/mail/memory-mail.driver.js';
import { createTestApp, resetDatabase, type TestApp, testLogin } from './utils.js';

const DAY_MS = 24 * 60 * 60 * 1000;

/** Stands in for Mercado Pago's Orders API; the card token picks the answer. */
class FakeCardProvider implements PaymentProvider {
  readonly mode = PaymentMode.Onetime;
  readonly notificationTypes = ['payment', 'order'];
  /** What `GET /v1/orders/{id}` answers, by order id. */
  readonly orders = new Map<string, ProviderUpdate>();
  fetches = 0;
  readonly charges: CardPaymentInput[] = [];
  readonly cancelled: string[] = [];
  private nextPaymentId = 1000;

  isAvailable(): boolean {
    return true;
  }

  createCheckout(input: CheckoutInput): Promise<CheckoutSession> {
    return Promise.resolve({
      externalId: `pref-${input.subscriptionId}`,
      redirectUrl: `https://checkout.fake/${input.subscriptionId}`,
    });
  }

  chargeCard(input: CardPaymentInput): Promise<CardPaymentResult> {
    this.charges.push(input);
    const externalId = `ORD01TEST${(this.nextPaymentId += 1)}`;
    switch (input.token) {
      case 'approve': {
        const update: ProviderUpdate = {
          subscriptionId: input.subscriptionId,
          status: SubscriptionStatus.Authorized,
          period: { kind: 'extend', days: 30, paymentId: `PAY01TEST${this.nextPaymentId}` },
        };
        this.orders.set(externalId, update);
        return Promise.resolve({ status: 'approved', externalId, update });
      }
      case 'reject':
        return Promise.resolve({
          status: 'rejected',
          externalId,
          detail: 'cc_rejected_insufficient_amount',
        });
      default:
        return Promise.reject(new PaymentProviderError('Mercado Pago is down'));
    }
  }

  fetchUpdate(type: string, resourceId: string): Promise<ProviderUpdate | null> {
    this.fetches += 1;
    return Promise.resolve(type === 'order' ? (this.orders.get(resourceId) ?? null) : null);
  }

  sync(): Promise<ProviderUpdate | null> {
    return Promise.resolve(null);
  }

  cancel(externalId: string): Promise<void> {
    this.cancelled.push(externalId);
    return Promise.resolve();
  }
}

/** The preapproval side, which cannot take a card in Waven. */
const recurring: PaymentProvider = {
  mode: PaymentMode.Preapproval,
  notificationTypes: ['subscription_preapproval'],
  isAvailable: () => true,
  createCheckout: () => Promise.reject(new PaymentProviderError('Not used')),
  fetchUpdate: () => Promise.resolve(null),
  sync: () => Promise.resolve(null),
  cancel: () => Promise.resolve(),
};

const CARD = {
  paymentMethodId: 'master',
  paymentTypeId: 'credit_card',
  identification: { type: 'DNI', number: '12345678' },
};

describe('Billing card payments (e2e)', () => {
  let ctx: TestApp;
  let fan: { Authorization: string };
  const onetime = new FakeCardProvider();

  beforeAll(async () => {
    // Card payments only exist in onetime mode; Vitest isolates this file's env.
    process.env.PAYMENT_MODE = 'onetime';
    ctx = await createTestApp((builder) =>
      builder
        .overrideProvider(PAYMENT_PROVIDERS)
        .useValue([recurring, onetime] satisfies PaymentProvider[]),
    );
    await resetDatabase(ctx.app);
    const login = await testLogin(ctx.server, { email: 'card@waven.test' });
    fan = { Authorization: `Bearer ${login.accessToken}` };
  });

  afterAll(async () => {
    await ctx?.app.close();
  });

  const pay = (token: string, expected: number) =>
    request(ctx.server)
      .post('/billing/payments')
      .set(fan)
      .send({ token, ...CARD })
      .expect(expected);

  it('gives the web the public key for the card form', async () => {
    const response = await request(ctx.server).get('/billing/plans').set(fan).expect(200);
    expect(response.body).toMatchObject({ mode: 'onetime', publicKey: 'TEST-public-key' });
  });

  it('requires a session', async () => {
    await request(ctx.server)
      .post('/billing/payments')
      .send({ token: 'approve', ...CARD })
      .expect(401);
  });

  it('validates the card fields', async () => {
    await request(ctx.server)
      .post('/billing/payments')
      .set(fan)
      .send({ token: '', paymentMethodId: 'Master Card!' })
      .expect(400);
    expect(onetime.charges).toHaveLength(0);
  });

  it('keeps no subscription when the provider fails', async () => {
    const response = await pay('fail', 502);
    expect(response.body.code).toBe('PAYMENT_PROVIDER_ERROR');
    const status = await request(ctx.server).get('/billing/subscription').set(fan).expect(200);
    expect(status.body).toEqual({ plan: 'free', subscription: null });
  });

  it('drops a rejected payment so the card can be retried', async () => {
    const response = await pay('reject', 200);

    expect(response.body).toEqual({
      result: 'rejected',
      statusDetail: 'cc_rejected_insufficient_amount',
      status: { plan: 'free', subscription: null },
    });
  });

  it('activates Premium from an approved payment', async () => {
    const before = Date.now();
    const response = await pay('approve', 200);

    expect(response.body).toMatchObject({
      result: 'approved',
      statusDetail: null,
      status: { plan: 'premium', subscription: { mode: 'onetime', status: 'authorized' } },
    });
    const end = new Date(response.body.status.subscription.currentPeriodEnd as string).getTime();
    expect(end).toBeGreaterThanOrEqual(before + 30 * DAY_MS);
    expect(onetime.charges.at(-1)).toMatchObject({
      subscriptionId: response.body.status.subscription.id,
      amount: 2999,
      payerEmail: 'card@waven.test',
      token: 'approve',
      paymentMethodId: 'master',
      paymentTypeId: 'credit_card',
      identification: { type: 'DNI', number: '12345678' },
    });
    await vi.waitFor(() =>
      expect(
        ctx.app
          .get<MemoryMailDriver>(MAIL_DRIVER)
          .to('card@waven.test')
          .filter((message) => message.subject === 'Welcome to Waven Premium'),
      ).toHaveLength(1),
    );
  });

  it('reads the order webhook from the API without extending the pass twice', async () => {
    const before = (await request(ctx.server).get('/billing/subscription').set(fan).expect(200))
      .body as { subscription: { currentPeriodEnd: string } };
    const orderId = 'ORD01TEST1003';
    const requestId = 'req-order-1';
    const ts = String(Date.now());
    // Mercado Pago signs alphanumeric ids in lowercase.
    const v1 = signManifest(buildManifest(orderId, requestId, ts), 'test-webhook-secret');

    const response = await request(ctx.server)
      .post(`/webhooks/mercadopago?data.id=${orderId}&type=order`)
      .set('x-signature', `ts=${ts},v1=${v1}`)
      .set('x-request-id', requestId)
      .send({ id: 'evt-order-1', type: 'order', action: 'order.processed', data: { id: orderId } })
      .expect(200);

    expect(response.body.result).toBe('processed');
    expect(onetime.fetches).toBe(1);
    const after = (await request(ctx.server).get('/billing/subscription').set(fan).expect(200))
      .body as { subscription: { currentPeriodEnd: string } };
    expect(after.subscription.currentPeriodEnd).toBe(before.subscription.currentPeriodEnd);
  });

  it('refuses a second payment while the pass runs', async () => {
    const response = await pay('approve', 409);
    expect(response.body.code).toBe('SUBSCRIPTION_EXISTS');
  });

  it('cancels a card pass through the provider and keeps Premium', async () => {
    const response = await request(ctx.server)
      .post('/billing/subscription/cancel')
      .set(fan)
      .expect(200);
    expect(onetime.cancelled).toEqual(['ORD01TEST1003']);
    expect(response.body).toMatchObject({ plan: 'premium', subscription: { status: 'cancelled' } });
  });
});
