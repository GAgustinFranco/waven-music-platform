'use client';

import { type QueryClient, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  billingKeys,
  billingStatusQuery,
  cancelSubscription,
  payWithCard,
  startCheckout,
} from '@/lib/api/billing';
import { meKeys } from '@/lib/api/queries';
import { apiErrorMessage } from '@/lib/i18n/api-errors';
import { useT } from '@/lib/i18n/i18n-provider';

export interface CheckoutRequest {
  /** A tab opened by `openCheckoutTab()` in the click, or `null` to leave the app. */
  tab: Window | null;
  /** Expires the user's unfinished checkout first, so a closed one can be opened again. */
  restart?: boolean;
}

/**
 * `POST /billing/checkout`, then sends the browser to Mercado Pago's checkout:
 * in the given tab, so this page stays, or in this one when there is none.
 */
export function useCheckout() {
  const t = useT();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ restart }: CheckoutRequest): Promise<string | null> => {
      if (restart && !(await dropPending(queryClient))) {
        return null;
      }
      return startCheckout();
    },
    onSuccess: (redirectUrl, { tab }) => {
      if (redirectUrl === null) {
        // The checkout was settled meanwhile; the fetched status already shows it.
        tab?.close();
        void queryClient.invalidateQueries({ queryKey: meKeys.all });
        return;
      }
      if (tab && !tab.closed) {
        tab.location.href = redirectUrl;
        // The checkout is now pending; the page shows it and refetches when the tab regains focus.
        void queryClient.invalidateQueries({ queryKey: billingKeys.status() });
        return;
      }
      window.location.assign(redirectUrl);
    },
    onError: (error, { tab }) => {
      tab?.close();
      toast.error(apiErrorMessage(error, t, t.billing.checkoutError));
      void queryClient.invalidateQueries({ queryKey: billingKeys.status() });
    },
  });
}

/** `POST /billing/payments`: the answer carries the new status, so it replaces the cached one. */
export function useCardPayment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: payWithCard,
    onSuccess: (result) => {
      queryClient.setQueryData(billingKeys.status(), result.status);
      if (result.result === 'approved') {
        // The plan, its limits and the appearance all come from /me.
        void queryClient.invalidateQueries({ queryKey: meKeys.all });
      }
    },
    onError: () => {
      void queryClient.invalidateQueries({ queryKey: billingKeys.status() });
    },
  });
}

/**
 * Expires an unfinished checkout so the card form can be opened. Resolves to
 * `false` when it was settled meanwhile (the fetched status already shows it).
 */
export function useDropPendingCheckout() {
  const t = useT();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => dropPending(queryClient),
    onError: (error) => {
      toast.error(apiErrorMessage(error, t, t.billing.checkoutError));
      void queryClient.invalidateQueries({ queryKey: billingKeys.status() });
    },
  });
}

/** Fresh from the API, which asks Mercado Pago first: a checkout paid meanwhile is never cancelled. */
async function dropPending(queryClient: QueryClient): Promise<boolean> {
  const status = await queryClient.fetchQuery({ ...billingStatusQuery(), staleTime: 0 });
  if (status.subscription?.status !== 'pending') {
    void queryClient.invalidateQueries({ queryKey: meKeys.all });
    return false;
  }
  queryClient.setQueryData(billingKeys.status(), await cancelSubscription());
  return true;
}

/** `POST /billing/subscription/cancel`: the answer replaces the cached status. */
export function useCancelSubscription() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: cancelSubscription,
    onSuccess: (status) => {
      queryClient.setQueryData(billingKeys.status(), status);
      void queryClient.invalidateQueries({ queryKey: meKeys.all });
    },
  });
}
