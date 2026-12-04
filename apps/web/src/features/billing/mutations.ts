'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { billingKeys, cancelSubscription, startCheckout } from '@/lib/api/billing';
import { meKeys } from '@/lib/api/queries';
import { apiErrorMessage } from '@/lib/i18n/api-errors';
import { useT } from '@/lib/i18n/i18n-provider';

/**
 * `POST /billing/checkout`, then sends the browser to Mercado Pago's checkout.
 * `mutate(tab)` takes a tab opened by `openCheckoutTab()` in the click: the
 * checkout loads there and this page stays. Without one, the app itself leaves.
 */
export function useCheckout() {
  const t = useT();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (_tab: Window | null) => startCheckout(),
    onSuccess: (redirectUrl, tab) => {
      if (tab && !tab.closed) {
        tab.location.href = redirectUrl;
        // The checkout is now pending; the page shows it and refetches when the tab regains focus.
        void queryClient.invalidateQueries({ queryKey: billingKeys.status() });
        return;
      }
      window.location.assign(redirectUrl);
    },
    onError: (error, tab) => {
      tab?.close();
      toast.error(apiErrorMessage(error, t, t.billing.checkoutError));
      void queryClient.invalidateQueries({ queryKey: billingKeys.status() });
    },
  });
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
