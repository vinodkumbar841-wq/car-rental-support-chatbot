import api from './api';

const RAZORPAY_SCRIPT_SRC = 'https://checkout.razorpay.com/v1/checkout.js';

export function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }

    const existing = document.querySelector(`script[src="${RAZORPAY_SCRIPT_SRC}"]`);
    if (existing) {
      existing.addEventListener('load', () => resolve(Boolean(window.Razorpay)), { once: true });
      existing.addEventListener('error', () => resolve(false), { once: true });
      return;
    }

    const script = document.createElement('script');
    script.src = RAZORPAY_SCRIPT_SRC;
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export async function getRazorpayGatewayConfig() {
  const { data } = await api.get('/payments/config');
  return data.razorpay || { configured: false, keyId: null, currency: 'INR' };
}

/**
 * Create a backend Razorpay order, open Razorpay Checkout popup, and verify HMAC signature.
 */
export async function launchRazorpayCheckout({
  bookingId,
  companyName = 'Car Rental',
  onVerified,
  onError,
  onDismiss,
}) {
  const scriptLoaded = await loadRazorpayScript();
  if (!scriptLoaded || !window.Razorpay) {
    throw new Error('Could not load Razorpay Checkout SDK. Please check your internet connection.');
  }

  const { data: orderData } = await api.post('/payments/razorpay/order', { bookingId });

  const options = {
    key: orderData.keyId,
    amount: orderData.order.amount,
    currency: orderData.order.currency || 'INR',
    name: companyName,
    description: `Booking ${orderData.booking.bookingId} — ${orderData.booking.vehicleName}`,
    order_id: orderData.order.id,
    prefill: orderData.prefill || {},
    notes: {
      bookingId: orderData.booking.bookingId,
    },
    theme: {
      color: '#1D63FF',
    },
    handler: async (response) => {
      try {
        const { data: verifyData } = await api.post('/payments/razorpay/verify', {
          bookingId: orderData.booking._id,
          razorpay_order_id: response.razorpay_order_id,
          razorpay_payment_id: response.razorpay_payment_id,
          razorpay_signature: response.razorpay_signature,
        });
        onVerified?.(verifyData);
      } catch (err) {
        onError?.(err.response?.data?.message || 'Razorpay payment verification failed.');
      }
    },
    modal: {
      ondismiss: () => {
        onDismiss?.();
      },
    },
  };

  const rzp = new window.Razorpay(options);
  rzp.on('payment.failed', (resp) => {
    onError?.(resp?.error?.description || 'Razorpay payment failed. Please try again.');
  });
  rzp.open();
}
