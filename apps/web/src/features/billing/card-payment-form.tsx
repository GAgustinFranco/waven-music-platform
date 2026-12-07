'use client';

import { CardPayment, initMercadoPago } from '@mercadopago/sdk-react';
import { useQuery } from '@tanstack/react-query';
import { CircleAlert, Clock, CreditCard, Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { meQuery } from '@/lib/api/queries';
import { apiErrorMessage } from '@/lib/i18n/api-errors';
import { useLocale, useT } from '@/lib/i18n/i18n-provider';
import {
  type BrickAdditionalData,
  type BrickFormData,
  brickInitialization,
  brickLocale,
  brickVariables,
  rejectionReason,
  toCardPayment,
} from './card-payment';
import { TAKEN_PARAM } from './checkout-handoff';
import { useCardPayment } from './mutations';
import { SandboxCardDetails } from './sandbox-card-details';

type Outcome = { kind: 'rejected'; reason: string } | { kind: 'pending' } | null;

/** Mercado Pago's SDK keeps one global instance; set it up once per key and locale. */
let initialized: string | null = null;
function ensureMercadoPago(publicKey: string, locale: 'en-US' | 'es-AR') {
  const key = `${publicKey}:${locale}`;
  if (initialized !== key) {
    initMercadoPago(publicKey, { locale });
    initialized = key;
  }
}

const noop = () => {};

/** The test card values typed into the Brick, in its order; the ID comes prefilled. */
const BRICK_FIELDS = ['number', 'expiry', 'cvv', 'name'] as const;

interface CardPaymentFormProps {
  publicKey: string;
  amount: number;
  onClose: () => void;
}

/**
 * Mercado Pago's Card Payment Brick, embedded in the Premium page. The card is
 * tokenized by Mercado Pago and charged by our API, so the buyer never goes to
 * a mercadopago.com URL that a phone could hand over to the Mercado Pago app.
 */
export function CardPaymentForm({ publicKey, amount, onClose }: CardPaymentFormProps) {
  const t = useT();
  const locale = brickLocale(useLocale());
  const id = useId();
  const router = useRouter();
  const pay = useCardPayment();
  // Signed in already, so the session has loaded it.
  const email = useQuery(meQuery()).data?.email;
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [outcome, setOutcome] = useState<Outcome>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  ensureMercadoPago(publicKey, locale);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  // The Brick rebuilds itself whenever a prop changes, so every prop stays stable.
  const [initialization] = useState(() => brickInitialization(amount, email));
  const [customization] = useState(() => {
    const style = getComputedStyle(document.body);
    return {
      // Orders only takes credit and debit cards.
      paymentMethods: { maxInstallments: 1, types: { excluded: ['prepaid_card' as const] } },
      visual: {
        hideFormTitle: true,
        style: {
          theme: 'dark',
          customVariables: brickVariables((name) => style.getPropertyValue(name)),
        },
      },
    };
  });

  const submit = useRef<(form: BrickFormData, additional?: BrickAdditionalData) => Promise<void>>(
    async () => {},
  );
  useLayoutEffect(() => {
    submit.current = async (form, additional) => {
      setOutcome(null);
      try {
        const result = await pay.mutateAsync(toCardPayment(form, additional));
        if (result.result === 'approved') {
          // The result page celebrates the activation the API just confirmed.
          router.push(`/billing/return?${TAKEN_PARAM}=1`);
        } else if (result.result === 'pending') {
          setOutcome({ kind: 'pending' });
        } else {
          setOutcome({ kind: 'rejected', reason: rejectionReason(result.statusDetail, t) });
        }
      } catch (error) {
        toast.error(apiErrorMessage(error, t, t.billing.checkoutError));
      }
    };
  });
  const [callbacks] = useState(() => ({
    onSubmit: (form: BrickFormData, additional?: BrickAdditionalData) =>
      submit.current(form, additional),
    onReady: () => setReady(true),
    onError: (error: { type: string }) => {
      if (error.type === 'critical') {
        setFailed(true);
      }
    },
  }));

  return (
    <section
      aria-labelledby={`${id}-title`}
      className="bg-surface border-border flex max-w-(--premium-cards) flex-col gap-4 rounded-lg border p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h2
            id={`${id}-title`}
            ref={headingRef}
            tabIndex={-1}
            className="flex items-center gap-2 text-lg font-semibold focus-visible:outline-none"
          >
            <CreditCard aria-hidden="true" className="text-brand-2 size-5" />
            {t.billing.card.title}
          </h2>
          <p className="text-muted-foreground text-sm">{t.billing.card.intro}</p>
        </div>
        <Button variant="ghost" onClick={onClose} disabled={pay.isPending}>
          {t.billing.card.close}
        </Button>
      </div>

      {outcome?.kind === 'rejected' ? (
        <div
          role="alert"
          className="border-danger/40 bg-danger/10 flex gap-3 rounded-md border p-3 text-sm"
        >
          <CircleAlert aria-hidden="true" className="text-danger size-5 shrink-0" />
          <div className="flex flex-col gap-1">
            <p className="font-semibold">{t.billing.card.declinedTitle}</p>
            <p>{`${outcome.reason} ${t.billing.card.nothingCharged}`}</p>
          </div>
        </div>
      ) : outcome?.kind === 'pending' ? (
        <p role="status" className="bg-surface-2 flex gap-3 rounded-md p-3 text-sm">
          <Clock aria-hidden="true" className="text-warning size-5 shrink-0" />
          {t.billing.card.pending}
        </p>
      ) : null}

      {failed ? (
        <p role="alert" className="text-danger text-sm">
          {t.billing.card.loadError}
        </p>
      ) : !ready ? (
        <p role="status" className="text-muted-foreground flex items-center gap-2 text-sm">
          <Loader2 aria-hidden="true" className="size-4 animate-spin motion-reduce:animate-none" />
          {t.billing.card.loading}
        </p>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
        {/* First on phones, so the values to copy sit above the fields they go in. */}
        <div className="flex flex-col gap-2 lg:order-last">
          <SandboxCardDetails fields={BRICK_FIELDS} />
          <p className="text-muted-foreground text-xs">{t.billing.card.documentPrefilled}</p>
        </div>
        <div className={failed ? 'hidden' : undefined}>
          <CardPayment
            id={`card-payment-${id.replace(/[^\w-]/g, '')}`}
            locale={locale}
            initialization={initialization}
            customization={customization}
            onSubmit={callbacks.onSubmit}
            onReady={callbacks.onReady}
            onError={callbacks.onError}
            onBinChange={noop}
          />
        </div>
      </div>
    </section>
  );
}
