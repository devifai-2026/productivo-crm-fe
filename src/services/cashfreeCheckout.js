// Loads the Cashfree Checkout JS SDK (from CDN — no npm dependency) and opens
// the hosted checkout as a popup modal over the current page.
//
// Usage:
//   await openCashfreeCheckout({ paymentSessionId });
// Resolves when the modal closes (paid, dismissed, or failed). The caller then
// hits /payments/verify?pid=... to get the authoritative status from our backend.

const SDK_SRC = 'https://sdk.cashfree.com/js/v3/cashfree.js';

// Production keys → production SDK mode. Switch to "sandbox" only when testing
// with test keys against the sandbox base URL.
const CASHFREE_MODE = 'production';

let sdkPromise = null;

function loadSdk() {
  if (window.Cashfree) return Promise.resolve(window.Cashfree);
  if (sdkPromise) return sdkPromise;

  sdkPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${SDK_SRC}"]`);
    if (existing) {
      existing.addEventListener('load', () => resolve(window.Cashfree));
      existing.addEventListener('error', () => reject(new Error('Failed to load Cashfree SDK')));
      return;
    }
    const s = document.createElement('script');
    s.src = SDK_SRC;
    s.async = true;
    s.onload = () => resolve(window.Cashfree);
    s.onerror = () => {
      sdkPromise = null;
      reject(new Error('Failed to load Cashfree SDK'));
    };
    document.head.appendChild(s);
  });
  return sdkPromise;
}

/**
 * Open the Cashfree checkout modal for a payment session.
 * @returns {Promise<object>} the SDK result ({ paymentDetails } on success, { error } otherwise)
 */
export async function openCashfreeCheckout({ paymentSessionId }) {
  if (!paymentSessionId) throw new Error('Missing paymentSessionId');
  const Cashfree = await loadSdk();
  const cashfree = Cashfree({ mode: CASHFREE_MODE });
  // redirectTarget "_modal" → opens the hosted checkout as an overlay on this page.
  return cashfree.checkout({
    paymentSessionId,
    redirectTarget: '_modal',
  });
}

export default openCashfreeCheckout;
