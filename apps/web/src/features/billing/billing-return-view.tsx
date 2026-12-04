'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CircleCheck, CircleDashed, CircleX, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { useSessionReady } from '@/features/auth/use-session-ready';
import { billingStatusQuery } from '@/lib/api/billing';
import { meKeys } from '@/lib/api/queries';
import { claimActivation } from './activation';
import { CHECKOUT_CHANNEL, requestHandoff, TAKEN_PARAM } from './checkout-handoff';
import { PremiumActivation } from './premium-activation';
import { checkoutOutcome } from './subscription';
import { useT } from '@/lib/i18n/i18n-provider';

const POLL_MS = 2000;
/** After this long the page stops polling and says the confirmation may come later. */
const GIVE_UP_MS = 60_000;
/** How long a handed-off tab waits to be closed before showing the result anyway. */
const CLOSE_GRACE_MS = 300;

/**
 * Where Mercado Pago sends the buyer back (ARCHITECTURE §4, payment flow). The
 * webhook may land a few seconds later, so it polls `GET /billing/subscription`
 * until the subscription leaves `pending`.
 */
export function BillingReturnView() {
  const t = useT();
  const ready = useSessionReady();
  const queryClient = useQueryClient();
  const [gaveUp, setGaveUp] = useState(false);
  const [celebrating, setCelebrating] = useState(false);
  /** Whether this tab shows the result: no open Premium page took it over. */
  const [kept, setKept] = useState(false);

  // Back in the checkout tab: hand the result to the Premium page that opened it
  // and close, so the app is not left open twice. A timer, not the effect body,
  // so Strict Mode's double run announces the return only once.
  useEffect(() => {
    let cancelled = false;
    let channel: BroadcastChannel | null = null;
    const keep = () => {
      if (!cancelled) {
        setKept(true);
      }
    };
    const timer = window.setTimeout(() => {
      const taken = new URLSearchParams(window.location.search).has(TAKEN_PARAM);
      if (taken || typeof BroadcastChannel === 'undefined') {
        keep();
        return;
      }
      channel = new BroadcastChannel(CHECKOUT_CHANNEL);
      void requestHandoff(channel, crypto.randomUUID()).then((handedOff) => {
        if (!handedOff) {
          keep();
          return;
        }
        window.close();
        // Still here: the browser refused to close the tab, so it shows the result too.
        window.setTimeout(keep, CLOSE_GRACE_MS);
      });
    }, 0);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      channel?.close();
    };
  }, []);

  const status = useQuery({
    ...billingStatusQuery(),
    enabled: ready,
    refetchInterval: (query) => {
      const data = query.state.data;
      return gaveUp || (data && checkoutOutcome(data) !== 'waiting') ? false : POLL_MS;
    },
  });
  const outcome = status.data ? checkoutOutcome(status.data) : 'waiting';
  const subscriptionId = status.data?.subscription?.id ?? null;

  useEffect(() => {
    const timer = window.setTimeout(() => setGaveUp(true), GIVE_UP_MS);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (outcome === 'premium') {
      // The plan, its limits and the appearance all come from /me.
      void queryClient.invalidateQueries({ queryKey: meKeys.all });
    }
  }, [outcome, queryClient]);

  // Celebrate once per activation (the API confirmed it, never the return URL).
  // Claiming in the frame, not the effect, keeps Strict Mode's double run from
  // spending the claim on an effect that is torn down at once.
  useEffect(() => {
    if (outcome !== 'premium' || !subscriptionId || !kept) {
      return;
    }
    const frame = window.requestAnimationFrame(() => {
      if (claimActivation(window.localStorage, subscriptionId)) {
        setCelebrating(true);
      }
    });
    return () => window.cancelAnimationFrame(frame);
  }, [outcome, subscriptionId, kept]);

  const view =
    outcome === 'premium'
      ? {
          icon: <CircleCheck aria-hidden="true" className="text-success size-12" />,
          title: t.billing.return.premiumTitle,
          body: t.billing.return.premiumBody,
        }
      : outcome === 'not-completed'
        ? {
            icon: <CircleX aria-hidden="true" className="text-danger size-12" />,
            title: t.billing.return.failedTitle,
            body: t.billing.return.failedBody,
          }
        : gaveUp || status.isError
          ? {
              icon: <CircleDashed aria-hidden="true" className="text-warning size-12" />,
              title: t.billing.return.lateTitle,
              body: t.billing.return.lateBody,
            }
          : {
              icon: (
                <Loader2
                  aria-hidden="true"
                  className="text-brand size-12 animate-spin motion-reduce:animate-none"
                />
              ),
              title: t.billing.return.waitingTitle,
              body: t.billing.return.waitingBody,
            };

  return (
    <div className="px-gutter lg:px-gutter-lg flex justify-center pt-24 pb-10">
      <section
        aria-live="polite"
        aria-busy={outcome === 'waiting' && !gaveUp && !status.isError}
        className="bg-surface flex w-full max-w-md flex-col items-center gap-4 rounded-lg p-8 text-center"
      >
        {view.icon}
        <h1 className="text-2xl font-bold tracking-tight">{view.title}</h1>
        <p className="text-muted-foreground text-sm">{view.body}</p>
        <div className="flex flex-wrap justify-center gap-2 pt-2">
          {outcome === 'premium' ? (
            <Button asChild className="bg-brand text-primary-foreground hover:bg-brand-hover">
              <Link href="/">{t.billing.return.start}</Link>
            </Button>
          ) : outcome === 'not-completed' ? (
            <Button asChild className="bg-brand text-primary-foreground hover:bg-brand-hover">
              <Link href="/premium">{t.billing.return.back}</Link>
            </Button>
          ) : null}
          <Button asChild variant="ghost">
            <Link href="/profile">{t.billing.return.profile}</Link>
          </Button>
        </div>
      </section>
      <PremiumActivation open={celebrating} onOpenChange={setCelebrating} />
    </div>
  );
}
