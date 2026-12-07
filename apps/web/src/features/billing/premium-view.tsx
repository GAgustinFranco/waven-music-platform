'use client';

import { useQuery } from '@tanstack/react-query';
import { Check, ExternalLink, Gem, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { type ReactNode, useEffect, useId, useState } from 'react';
import { ErrorState, LoadingStatus } from '@/components/catalog/states';
import { AnimatedNumber } from '@/components/ui/animated-number';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useSessionReady } from '@/features/auth/use-session-ready';
import { billingStatusQuery, type PlanOffer, plansQuery } from '@/lib/api/billing';
import { CardPaymentForm } from './card-payment-form';
import { CHECKOUT_CHANNEL, TAKEN_PARAM, takeOverReturns } from './checkout-handoff';
import { openCheckoutTab } from './checkout-tab';
import { useCheckout, useDropPendingCheckout } from './mutations';
import { PremiumBackdrop } from './premium-backdrop';
import { SandboxGuide } from './sandbox-guide';
import { planFeatures, priceFormat } from './subscription';
import { useT } from '@/lib/i18n/i18n-provider';

/** Plans page (US-14): compares Free and Premium and starts the Mercado Pago checkout. */
export function PremiumView() {
  const t = useT();
  const ready = useSessionReady();
  const plans = useQuery({ ...plansQuery(), enabled: ready });
  // 'always': coming back from a checkout tab shows what happened there.
  const status = useQuery({
    ...billingStatusQuery(),
    enabled: ready,
    refetchOnWindowFocus: 'always',
  });
  const router = useRouter();
  /** Whether the embedded card form is open. */
  const [paying, setPaying] = useState(false);
  // Hosted one-time checkouts run in their own tab: when Mercado Pago sends the buyer
  // back there, this page shows the result and that tab closes (see checkout-handoff.ts).
  const hosted = plans.data?.mode === 'onetime' && !plans.data.publicKey;
  useEffect(() => {
    if (!hosted || typeof BroadcastChannel === 'undefined') {
      return;
    }
    const channel = new BroadcastChannel(CHECKOUT_CHANNEL);
    const stop = takeOverReturns(channel, () => router.push(`/billing/return?${TAKEN_PARAM}=1`));
    return () => {
      stop();
      channel.close();
    };
  }, [hosted, router]);

  if (plans.isPending || status.isPending) {
    return <PremiumSkeleton />;
  }
  if (plans.isError || status.isError) {
    return (
      <div className="px-gutter lg:px-gutter-lg pt-20">
        <ErrorState
          as="h1"
          title={t.billing.plansError}
          onRetry={() => {
            void plans.refetch();
            void status.refetch();
          }}
          retrying={plans.isFetching || status.isFetching}
        />
      </div>
    );
  }

  const recurring = plans.data.mode === 'preapproval';
  // One-time payments take the card on this page when the API gives the public key:
  // no redirect to Mercado Pago, so phones never hand the checkout to its app.
  const publicKey = recurring ? null : plans.data.publicKey;
  const premiumAmount = plans.data.items.find((plan) => plan.id === 'premium')?.amount ?? 0;
  const current = status.data;

  return (
    <div className="premium-page px-gutter lg:px-gutter-lg @container relative isolate flex flex-1 flex-col gap-8 pt-20 pb-10">
      <PremiumBackdrop />
      <header className="flex max-w-2xl flex-col gap-2">
        <p className="text-brand-2 flex items-center gap-2 text-sm font-semibold">
          <Gem aria-hidden="true" className="size-4" />
          Waven Premium
        </p>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{t.billing.headline}</h1>
        <p className="text-muted-foreground">
          {recurring ? t.billing.introRecurring : t.billing.introOnetime}
        </p>
      </header>

      <div className="grid max-w-(--premium-cards) gap-6 md:grid-cols-2">
        {plans.data.items.map((plan) => (
          <PlanCard
            key={plan.id}
            plan={plan}
            recurring={recurring}
            current={current.plan === plan.id}
            subscriptionStatus={current.subscription?.status ?? null}
            onPay={publicKey ? () => setPaying(true) : null}
          />
        ))}
      </div>

      {publicKey && paying ? (
        <CardPaymentForm
          publicKey={publicKey}
          amount={premiumAmount}
          onClose={() => setPaying(false)}
        />
      ) : null}

      {/* Checkout Pro takes a guest card payment; subscriptions need a test buyer account instead. */}
      {recurring ? (
        <p className="text-muted-foreground max-w-2xl text-sm">{t.billing.sandboxNote}</p>
      ) : (
        <SandboxGuide embedded={publicKey !== null} paying={publicKey !== null && paying} />
      )}
    </div>
  );
}

interface PlanCardProps {
  plan: PlanOffer;
  recurring: boolean;
  current: boolean;
  subscriptionStatus: string | null;
  /** Opens the embedded card form; `null` when the checkout is Mercado Pago's page. */
  onPay: (() => void) | null;
}

function PlanCard({ plan, recurring, current, subscriptionStatus, onPay }: PlanCardProps) {
  const t = useT();
  const id = useId();
  const premium = plan.id === 'premium';
  const period =
    plan.amount === 0 ? null : ` / ${recurring ? t.billing.perMonth : t.billing.perThirtyDays}`;

  return (
    <section
      aria-labelledby={`${id}-title`}
      className={
        premium
          ? 'bg-surface border-brand/30 border-beam flex flex-col gap-5 rounded-lg border-2 p-6'
          : 'bg-surface border-border flex flex-col gap-5 rounded-lg border p-6'
      }
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h2 id={`${id}-title`} className="text-xl font-semibold">
            {plan.name}
          </h2>
          <p className="text-2xl font-bold tabular-nums">
            {`${plan.currency} `}
            <AnimatedNumber value={plan.amount} format={priceFormat(plan.amount)} />
            {period}
          </p>
        </div>
        {current ? (
          <span className="bg-surface-2 text-foreground rounded-full px-3 py-1 text-xs font-semibold">
            {t.profile.yourPlan}
          </span>
        ) : null}
      </div>

      <ul className="flex flex-col gap-2 text-sm">
        {planFeatures(plan.limits, t).map((feature) => (
          <li key={feature} className="flex items-center gap-2">
            <Check aria-hidden="true" className="text-success size-4 shrink-0" />
            {feature}
          </li>
        ))}
      </ul>

      {premium ? (
        <PremiumAction
          current={current}
          recurring={recurring}
          subscriptionStatus={subscriptionStatus}
          onPay={onPay}
        />
      ) : null}
    </section>
  );
}

function PremiumAction({
  current,
  recurring,
  subscriptionStatus,
  onPay,
}: {
  current: boolean;
  recurring: boolean;
  subscriptionStatus: string | null;
  onPay: (() => void) | null;
}) {
  const t = useT();
  const checkout = useCheckout();
  const dropPending = useDropPendingCheckout();
  // When the app itself leaves for Mercado Pago, the button stays busy until it does.
  const busy =
    checkout.isPending ||
    dropPending.isPending ||
    (checkout.isSuccess && checkout.variables.tab === null);
  // A hosted one-time checkout opens in a new tab, so the test card guide stays in view.
  const newTab = !recurring && !onPay;
  const start = (restart: boolean) => {
    if (onPay) {
      if (restart) {
        dropPending.mutate(undefined, { onSuccess: (dropped) => dropped && onPay() });
      } else {
        onPay();
      }
      return;
    }
    checkout.mutate({ tab: newTab ? openCheckoutTab(t.billing.opening) : null, restart });
  };

  // A one-time checkout whose tab was closed can be opened again (the old one expires).
  if (subscriptionStatus === 'pending' && !recurring) {
    return (
      <div className="mt-auto flex flex-col gap-3">
        <p className="text-muted-foreground text-sm">{t.billing.notePendingOnetime}</p>
        <CheckoutButton busy={busy} newTab={newTab} onClick={() => start(true)}>
          {t.billing.reopenCheckout}
        </CheckoutButton>
      </div>
    );
  }

  // A cancelled subscription can still give Premium until its period ends; the user may subscribe again.
  const open =
    subscriptionStatus === 'pending' ||
    subscriptionStatus === 'authorized' ||
    subscriptionStatus === 'paused';
  if (open) {
    const note =
      subscriptionStatus === 'pending'
        ? t.billing.notePending
        : subscriptionStatus === 'paused'
          ? t.billing.notePaused
          : t.billing.noteActive;
    return (
      <div className="mt-auto flex flex-col gap-3">
        <p className="text-muted-foreground text-sm">{note}</p>
        <Button asChild variant="secondary">
          <Link href="/profile">{t.billing.manage}</Link>
        </Button>
      </div>
    );
  }

  return (
    <CheckoutButton busy={busy} newTab={newTab} onClick={() => start(false)}>
      {current ? t.billing.subscribeAgain : t.billing.getPremium}
    </CheckoutButton>
  );
}

function CheckoutButton({
  busy,
  newTab,
  onClick,
  children,
}: {
  busy: boolean;
  newTab: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  const t = useT();
  return (
    <Button
      className="bg-brand text-primary-foreground hover:bg-brand-hover mt-auto"
      disabled={busy}
      onClick={onClick}
    >
      {busy ? (
        <>
          <Loader2 aria-hidden="true" className="animate-spin motion-reduce:animate-none" />
          {t.billing.opening}
        </>
      ) : (
        <>
          <Gem aria-hidden="true" />
          {children}
          {newTab ? (
            <>
              <ExternalLink aria-hidden="true" />
              <span className="sr-only">{` ${t.billing.newTab}`}</span>
            </>
          ) : null}
        </>
      )}
    </Button>
  );
}

/** Same boxes as the loaded page, so nothing shifts when it arrives. */
function PremiumSkeleton() {
  const t = useT();
  return (
    <div
      className="premium-page px-gutter lg:px-gutter-lg @container relative isolate flex flex-1 flex-col gap-8 pt-20 pb-10"
      aria-busy="true"
    >
      <PremiumBackdrop />
      <LoadingStatus label={t.billing.loadingPlans} />
      <div className="flex max-w-2xl flex-col gap-2">
        <Skeleton className="h-5 w-32" />
        <Skeleton className="h-10 w-80 max-w-full" />
        <Skeleton className="h-5 w-full" />
      </div>
      <div className="grid max-w-(--premium-cards) gap-6 md:grid-cols-2">
        <Skeleton className="h-72 rounded-lg" />
        <Skeleton className="h-72 rounded-lg" />
      </div>
    </div>
  );
}
