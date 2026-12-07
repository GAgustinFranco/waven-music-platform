import { Injectable } from '@nestjs/common';
import { isUUID } from 'class-validator';
import { PREMIUM_PERIOD_DAYS } from '../billing.constants.js';
import {
  type CardPaymentInput,
  type CardPaymentResult,
  type CheckoutInput,
  type CheckoutSession,
  type PaymentProvider,
  PaymentProviderError,
  type ProviderUpdate,
} from '../payment-provider.js';
import { PaymentMode, SubscriptionStatus } from '../subscription.entity.js';
import { isRecord, MercadoPagoClient, readId } from './mercadopago.client.js';

/** Translates a payment resource; exported for the unit tests. */
export function paymentToUpdate(resource: Record<string, unknown>): ProviderUpdate | null {
  const subscriptionId = readId(resource, 'external_reference');
  const paymentId = readId(resource, 'id');
  if (!subscriptionId || !isUUID(subscriptionId) || !paymentId) {
    return null;
  }
  switch (resource['status']) {
    case 'approved':
      return {
        subscriptionId,
        status: SubscriptionStatus.Authorized,
        period: { kind: 'extend', days: PREMIUM_PERIOD_DAYS, paymentId },
      };
    case 'refunded':
    case 'charged_back':
      return { subscriptionId, status: SubscriptionStatus.Cancelled, period: { kind: 'end' } };
    default:
      // pending, in_process or rejected: the buyer can still pay the same preference.
      return null;
  }
}

/** Order ids look like `ORD01J49MMW3SSBK5PSV3DFR32959`; preference ids are `<collector>-<uuid>`. */
export function isOrderId(externalId: string): boolean {
  return /^ORD[A-Z0-9]+$/.test(externalId);
}

const ORDER_TYPE = 'order';

/** The order's only payment (`transactions.payments[0]`), if any. */
function orderPayment(order: Record<string, unknown>): Record<string, unknown> | null {
  const transactions = order['transactions'];
  const payments = isRecord(transactions) ? transactions['payments'] : undefined;
  const first: unknown = Array.isArray(payments) ? payments[0] : undefined;
  return isRecord(first) ? first : null;
}

/** Translates an order of the Orders API; exported for the unit tests. */
export function orderToUpdate(order: Record<string, unknown>): ProviderUpdate | null {
  const subscriptionId = readId(order, 'external_reference');
  const orderId = readId(order, 'id');
  if (!subscriptionId || !isUUID(subscriptionId) || !orderId) {
    return null;
  }
  switch (order['status']) {
    case 'processed':
      return {
        subscriptionId,
        status: SubscriptionStatus.Authorized,
        period: {
          kind: 'extend',
          days: PREMIUM_PERIOD_DAYS,
          paymentId: readId(orderPayment(order) ?? {}, 'id') ?? orderId,
        },
      };
    case 'refunded':
    case 'charged_back':
      return { subscriptionId, status: SubscriptionStatus.Cancelled, period: { kind: 'end' } };
    default:
      // In review, waiting for the buyer, failed or expired: nothing was paid.
      return null;
  }
}

/** Translates the answer to `POST /v1/orders`; exported for the unit tests. */
export function cardPaymentResult(
  order: Record<string, unknown>,
  subscriptionId: string,
): CardPaymentResult {
  const externalId = readId(order, 'id');
  if (!externalId) {
    throw new PaymentProviderError('Mercado Pago order has no id');
  }
  switch (order['status']) {
    case 'processed': {
      const update = orderToUpdate(order);
      if (update?.subscriptionId !== subscriptionId) {
        throw new PaymentProviderError('Mercado Pago order has another external reference');
      }
      return { status: 'approved', externalId, update };
    }
    case 'processing':
    case 'action_required':
    case 'created':
      return { status: 'pending', externalId };
    default: {
      const detail = readId(orderPayment(order) ?? {}, 'status_detail');
      return { status: 'rejected', externalId, detail: detail ?? readId(order, 'status_detail') };
    }
  }
}

/**
 * One payment buys 30 days of Premium; nothing renews by itself. The card is
 * taken inside Waven (Card Payment Brick → Orders API, `POST /v1/orders`) when
 * the web has the public key, or through Checkout Pro's hosted page otherwise.
 * `/v1/payments` is not used for cards: it refuses test cards with the
 * `APP_USR` credentials of test users ("Unauthorized use of live credentials").
 */
@Injectable()
export class MercadoPagoCheckoutProProvider implements PaymentProvider {
  readonly mode = PaymentMode.Onetime;
  readonly notificationTypes = ['payment', ORDER_TYPE];

  constructor(private readonly client: MercadoPagoClient) {}

  isAvailable(): boolean {
    return this.client.isConfigured();
  }

  async createCheckout(input: CheckoutInput): Promise<CheckoutSession> {
    const backUrls = { success: input.backUrl, failure: input.backUrl, pending: input.backUrl };
    const created = await this.client.create(
      '/checkout/preferences',
      {
        items: [
          {
            id: 'premium-30-days',
            title: input.title,
            quantity: 1,
            unit_price: input.amount,
            currency_id: input.currency,
          },
        ],
        external_reference: input.subscriptionId,
        payer: { email: input.payerEmail },
        back_urls: backUrls,
        // Mercado Pago only returns automatically to https URLs.
        ...(input.backUrl.startsWith('https://') ? { auto_return: 'approved' } : {}),
      },
      input.subscriptionId,
    );
    const externalId = readId(created, 'id');
    const redirectUrl = readId(
      created,
      this.client.usesTestCredentials() ? 'sandbox_init_point' : 'init_point',
    );
    if (!externalId || !redirectUrl) {
      throw new PaymentProviderError('Mercado Pago preference has no id or init_point');
    }
    return { externalId, redirectUrl };
  }

  async chargeCard(input: CardPaymentInput): Promise<CardPaymentResult> {
    // Amounts are strings with two decimals in the Orders API.
    const amount = input.amount.toFixed(2);
    const created = await this.client.create(
      '/v1/orders',
      {
        type: 'online',
        processing_mode: 'automatic',
        total_amount: amount,
        external_reference: input.subscriptionId,
        payer: {
          email: input.payerEmail,
          ...(input.identification ? { identification: input.identification } : {}),
        },
        transactions: {
          payments: [
            {
              amount,
              payment_method: {
                id: input.paymentMethodId,
                type: input.paymentTypeId,
                token: input.token,
                installments: 1,
              },
            },
          ],
        },
      },
      input.subscriptionId,
      // The order exists but its payment failed: the body says why.
      [402],
    );
    return cardPaymentResult(created, input.subscriptionId);
  }

  async fetchUpdate(type: string, resourceId: string): Promise<ProviderUpdate | null> {
    if (type === ORDER_TYPE) {
      return this.fetchOrder(resourceId);
    }
    const payment = await this.client.find(`/v1/payments/${encodeURIComponent(resourceId)}`);
    return payment ? paymentToUpdate(payment) : null;
  }

  /**
   * A card order is read by its id; a Checkout Pro preference by the newest
   * approved payment of this checkout, found by its external reference.
   */
  async sync(subscriptionId: string, externalId: string): Promise<ProviderUpdate | null> {
    if (isOrderId(externalId)) {
      return this.fetchOrder(externalId);
    }
    const search = await this.client.find(
      `/v1/payments/search?external_reference=${encodeURIComponent(subscriptionId)}&sort=date_created&criteria=desc`,
    );
    const results = search && Array.isArray(search['results']) ? search['results'] : [];
    const approved = results.find(
      (payment): payment is Record<string, unknown> =>
        isRecord(payment) && payment['status'] === 'approved',
    );
    return approved ? paymentToUpdate(approved) : null;
  }

  /**
   * Nothing renews; expiring the preference stops a pending checkout from being
   * paid later. A card order has no preference and is charged when it is
   * created, so there is nothing to stop.
   */
  async cancel(externalId: string): Promise<void> {
    if (isOrderId(externalId)) {
      return;
    }
    await this.client.update(`/checkout/preferences/${encodeURIComponent(externalId)}`, {
      expires: true,
      expiration_date_to: new Date().toISOString(),
    });
  }

  private async fetchOrder(orderId: string): Promise<ProviderUpdate | null> {
    const order = await this.client.find(`/v1/orders/${encodeURIComponent(orderId)}`);
    return order ? orderToUpdate(order) : null;
  }
}
