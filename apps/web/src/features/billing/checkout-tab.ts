/**
 * Opens an empty tab for the checkout. It must run in the click itself: a tab
 * opened after awaiting the API is blocked as a pop-up. `null` when blocked.
 */
export function openCheckoutTab(loading: string): Window | null {
  const tab = window.open('', '_blank');
  if (tab) {
    // Mercado Pago's page must not be able to navigate this one.
    tab.opener = null;
    // A blank tab would look broken while a sleeping API wakes up.
    tab.document.title = loading;
    tab.document.body.textContent = loading;
  }
  return tab;
}
