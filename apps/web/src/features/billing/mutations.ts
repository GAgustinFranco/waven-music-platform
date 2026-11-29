'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { billingKeys, cancelSubscription, startCheckout } from '@/lib/api/billing';
import { meKeys } from '@/lib/api/queries';
import { apiErrorMessage } from '@/lib/i18n/api-errors';
import { useT } from '@/lib/i18n/i18n-provider';

/** `POST /billing/checkout`, then leaves the app for Mercado Pago's checkout. */
export function useCheckout() {
  const t = useT();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: startCheckout,
    onSuccess: (redirectUrl) => {
      window.location.assign(redirectUrl);
    },
    onError: (error) => {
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
