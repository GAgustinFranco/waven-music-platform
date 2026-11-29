'use client';

import { useQuery } from '@tanstack/react-query';
import { CreditCard } from 'lucide-react';
import { useId, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { billingStatusQuery } from '@/lib/api/billing';
import { useCancelSubscription } from './mutations';
import { describeSubscription, formatLongDate, formatPrice } from './subscription';
import { useLocale, useT } from '@/lib/i18n/i18n-provider';

const TONE = {
  success: 'bg-success/15 text-success',
  warning: 'bg-warning/15 text-warning',
  muted: 'bg-surface-2 text-muted-foreground',
} as const;

/** Subscription status and cancellation (US-15), shown on the profile page. */
export function SubscriptionCard({ enabled }: { enabled: boolean }) {
  const t = useT();
  const locale = useLocale();
  const id = useId();
  const status = useQuery({ ...billingStatusQuery(), enabled });
  const cancel = useCancelSubscription();
  const [confirming, setConfirming] = useState(false);

  if (status.isPending) {
    return <Skeleton className="h-40 rounded-lg lg:col-span-2" />;
  }
  const subscription = status.data?.subscription ?? null;
  if (status.isError || !subscription) {
    // Nothing to manage: the plan card already links to Premium.
    return null;
  }

  const summary = describeSubscription(subscription, t, locale);
  const recurring = subscription.mode === 'preapproval';
  const end = formatLongDate(subscription.currentPeriodEnd, locale);

  const onConfirm = () => {
    cancel.mutate(undefined, {
      onSuccess: () => {
        setConfirming(false);
        toast.success(t.billing.cancelled);
      },
      onError: () => toast.error(t.billing.cancelError),
    });
  };

  return (
    <section
      aria-labelledby={`${id}-title`}
      className="bg-surface flex flex-col gap-4 rounded-lg p-5 sm:p-6 lg:col-span-2 border border-transparent transition-[border-color,box-shadow] duration-200 ease-standard hover:border-foreground/12 hover:shadow-lg hover:shadow-black/30 focus-within:border-foreground/12"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id={`${id}-title`} className="flex items-center gap-2 text-xl font-semibold">
          <CreditCard aria-hidden="true" className="text-muted-foreground size-5" />
          {t.billing.subscription}
        </h2>
        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${TONE[summary.tone]}`}>
          {summary.label}
        </span>
      </div>
      <dl className="grid gap-3 text-sm sm:grid-cols-3">
        <div className="flex flex-col gap-0.5">
          <dt className="text-muted-foreground">{t.billing.billing}</dt>
          <dd>{recurring ? t.billing.monthly : t.billing.thirtyDays}</dd>
        </div>
        <div className="flex flex-col gap-0.5">
          <dt className="text-muted-foreground">{t.billing.price}</dt>
          <dd className="tabular-nums">
            {formatPrice(subscription.amount, subscription.currency, locale)}
          </dd>
        </div>
        <div className="flex flex-col gap-0.5">
          <dt className="text-muted-foreground">{t.billing.paidUntil}</dt>
          <dd>{end ?? '—'}</dd>
        </div>
      </dl>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-muted-foreground text-sm">{summary.detail}</p>
        {summary.cancellable ? (
          <Button variant="outline" className="shrink-0" onClick={() => setConfirming(true)}>
            {subscription.status === 'pending'
              ? t.billing.cancelCheckout
              : t.billing.cancelSubscription}
          </Button>
        ) : null}
      </div>

      <Dialog open={confirming} onOpenChange={(open) => !cancel.isPending && setConfirming(open)}>
        <DialogContent>
          <DialogTitle>
            {subscription.status === 'pending'
              ? t.billing.cancelCheckoutTitle
              : t.billing.cancelPremiumTitle}
          </DialogTitle>
          <DialogDescription>
            {subscription.status === 'pending'
              ? t.billing.cancelCheckoutDetail
              : end
                ? t.billing.cancelUntil(end, recurring)
                : t.billing.cancelNow}
          </DialogDescription>
          <DialogFooter>
            <Button
              variant="ghost"
              disabled={cancel.isPending}
              onClick={() => setConfirming(false)}
            >
              {t.billing.keepIt}
            </Button>
            <Button variant="destructive" disabled={cancel.isPending} onClick={onConfirm}>
              {cancel.isPending ? t.billing.cancelling : t.billing.yesCancel}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
