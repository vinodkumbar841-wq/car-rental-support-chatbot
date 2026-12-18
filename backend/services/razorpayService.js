const crypto = require('crypto');

const RAZORPAY_API_BASE = 'https://api.razorpay.com/v1';

function isRazorpayConfigured() {
  return Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
}

function getRazorpayPublicConfig() {
  return {
    configured: isRazorpayConfigured(),
    keyId: process.env.RAZORPAY_KEY_ID || null,
    currency: 'INR',
  };
}

function getAuthHeader() {
  const token = Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString('base64');
  return `Basic ${token}`;
}

/**
 * Create a Razorpay order in paise (INR * 100).
 */
async function createRazorpayOrder({ amountInInr, receipt, notes = {} }) {
  if (!isRazorpayConfigured()) {
    const err = new Error('Razorpay API keys (RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET) are not configured.');
    err.statusCode = 503;
    throw err;
  }

  const amountPaise = Math.round(Number(amountInInr) * 100);
  if (!Number.isFinite(amountPaise) || amountPaise < 100) {
    const err = new Error('Minimum Razorpay order amount is ₹1 (100 paise).');
    err.statusCode = 400;
    throw err;
  }

  const response = await fetch(`${RAZORPAY_API_BASE}/orders`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: getAuthHeader(),
    },
    body: JSON.stringify({
      amount: amountPaise,
      currency: 'INR',
      receipt: String(receipt).slice(0, 40),
      notes,
    }),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const msg = data?.error?.description || `Razorpay order creation failed (${response.status}).`;
    const err = new Error(msg);
    err.statusCode = response.status >= 400 && response.status < 500 ? response.status : 502;
    throw err;
  }

  return data;
}

/**
 * Constant-time HMAC-SHA256 verification for Razorpay Checkout callback signature.
 */
function verifyRazorpayPaymentSignature({ orderId, paymentId, signature, secret = process.env.RAZORPAY_KEY_SECRET }) {
  if (!orderId || !paymentId || !signature || !secret) return false;
  const expected = crypto.createHmac('sha256', secret).update(`${orderId}|${paymentId}`).digest('hex');
  const expectedBuf = Buffer.from(expected, 'utf8');
  const providedBuf = Buffer.from(String(signature), 'utf8');
  if (expectedBuf.length !== providedBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, providedBuf);
}

/**
 * Constant-time HMAC-SHA256 verification for Razorpay Webhook signature.
 */
function verifyRazorpayWebhookSignature({ rawBody, signature, webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET }) {
  if (!rawBody || !signature || !webhookSecret) return false;
  const expected = crypto.createHmac('sha256', webhookSecret).update(rawBody).digest('hex');
  const expectedBuf = Buffer.from(expected, 'utf8');
  const providedBuf = Buffer.from(String(signature), 'utf8');
  if (expectedBuf.length !== providedBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, providedBuf);
}

async function fetchRazorpayPayment(paymentId) {
  if (!isRazorpayConfigured() || !paymentId) return null;
  const response = await fetch(`${RAZORPAY_API_BASE}/payments/${encodeURIComponent(paymentId)}`, {
    headers: { Authorization: getAuthHeader() },
  });
  if (!response.ok) return null;
  return response.json().catch(() => null);
}

async function refundRazorpayPayment(paymentId, amountInInr) {
  if (!isRazorpayConfigured()) {
    const err = new Error('Razorpay API keys are not configured.');
    err.statusCode = 503;
    throw err;
  }
  const payload = amountInInr ? { amount: Math.round(Number(amountInInr) * 100) } : {};
  const response = await fetch(`${RAZORPAY_API_BASE}/payments/${encodeURIComponent(paymentId)}/refund`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: getAuthHeader(),
    },
    body: JSON.stringify(payload),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data?.error?.description || 'Razorpay refund failed.');
  }
  return data;
}

module.exports = {
  isRazorpayConfigured,
  getRazorpayPublicConfig,
  createRazorpayOrder,
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature,
  fetchRazorpayPayment,
  refundRazorpayPayment,
};
